window.V = window.V || {};
// Definições de criaturas. A IA (src/enemy.js) é genérica e lê estes parâmetros.
V.ENEMIES = {
  lobo_demonio: {
    name: 'Lobo Demônio', draw: 'wolf', level: 1, xp: 20,
    hp: 36, w: 74, h: 46, speed: 70, chaseSpeed: 205, sight: 420, hearing: 150, wakeRange: 330, loseTime: 4.5,
    attack: { range: 78, windup: 0.5, active: 0.18, recover: 0.9, dmg: 8, lunge: 260, hitW: 70, hitH: 44, cooldown: 0.4 },
    flee: { at: 0.3, time: 3.2 }, patrol: 160, stunMul: 1,
    drops: [{ item: 'carne', chance: 0.6 }],
  },
  carniceiro: {
    name: 'Carniceiro', draw: 'carniceiro', sprite: 'duas_cabecas', level: 3, xp: 45,
    hp: 80, w: 50, h: 116, speed: 60, chaseSpeed: 150, sight: 380, hearing: 160, wakeRange: 300, loseTime: 5,
    attack: { range: 70, windup: 0.6, active: 0.2, recover: 1.0, dmg: 14, lunge: 150, hitW: 80, hitH: 90, cooldown: 0.5 },
    flee: null, patrol: 120, stunMul: 0.6,
    drops: [{ item: 'carne', chance: 0.5 }],
  },
  chorador: {
    name: 'Chorador', draw: 'chorador', sprite: 'demonio', level: 2, xp: 30,
    hp: 52, w: 78, h: 44, speed: 80, chaseSpeed: 230, sight: 400, hearing: 190, wakeRange: 340, loseTime: 4,
    attack: { range: 70, windup: 0.4, active: 0.2, recover: 0.8, dmg: 10, lunge: 300, hitW: 74, hitH: 44, cooldown: 0.3 },
    flee: { at: 0.25, time: 2.5 }, patrol: 140, stunMul: 1,
    drops: [],
  },
  tecela: {
    name: 'Tecelã', draw: 'tecela', sprite: 'mulher', level: 5, xp: 80,
    hp: 120, w: 110, h: 84, speed: 50, chaseSpeed: 130, sight: 450, hearing: 140, wakeRange: 360, loseTime: 6,
    attack: { range: 84, windup: 0.75, active: 0.25, recover: 1.2, dmg: 20, lunge: 120, hitW: 100, hitH: 80, cooldown: 0.6 },
    flee: null, patrol: 100, stunMul: 0.4,
    drops: [{ item: 'carne', chance: 0.8 }],
  },
  gestante: {
    name: 'Gestante', draw: 'gestante', sprite: 'abominacao', level: 4, xp: 65,
    hp: 100, w: 56, h: 124, speed: 45, chaseSpeed: 120, sight: 360, hearing: 170, wakeRange: 280, loseTime: 5,
    attack: { range: 76, windup: 0.8, active: 0.2, recover: 1.1, dmg: 17, lunge: 100, hitW: 84, hitH: 100, cooldown: 0.5 },
    flee: null, patrol: 90, stunMul: 0.5,
    drops: [],
  },
  coisa_agua: {
    name: 'A Coisa na Água', draw: 'gestante', sprite: 'abominacao', level: 6, xp: 150,
    hp: 190, w: 92, h: 120, speed: 50, chaseSpeed: 170, sight: 420, hearing: 200, wakeRange: 360, loseTime: 6,
    attack: { range: 84, windup: 0.7, active: 0.3, recover: 1.0, dmg: 20, lunge: 240, hitW: 104, hitH: 100, cooldown: 0.5 },
    flee: null, patrol: 80, stunMul: 0.3,
    drops: [{ item: 'carne', chance: 1 }],
  },
  colosso: {
    name: 'Colosso Infernal', draw: 'carniceiro', sprite: 'colosso', level: 8, xp: 220,
    hp: 260, w: 96, h: 112, speed: 55, chaseSpeed: 150, sight: 460, hearing: 200, wakeRange: 380, loseTime: 6,
    attack: { range: 96, windup: 0.8, active: 0.3, recover: 1.2, dmg: 28, lunge: 260, hitW: 120, hitH: 100, cooldown: 0.6 },
    flee: null, patrol: 110, stunMul: 0.25,
    drops: [{ item: 'carne', chance: 1 }],
  },
  descarnado: {
    name: 'Descarnado', draw: 'carniceiro', sprite: 'esqueleto_carne', level: 3, xp: 40,
    hp: 70, w: 46, h: 100, speed: 70, chaseSpeed: 170, sight: 400, hearing: 170, wakeRange: 320, loseTime: 4.5,
    attack: { range: 64, windup: 0.5, active: 0.2, recover: 0.9, dmg: 12, lunge: 240, hitW: 76, hitH: 80, cooldown: 0.4 },
    flee: null, patrol: 130, stunMul: 0.7,
    drops: [],
  },
  ceifador: {
    name: 'Ceifador de Garras', draw: 'carniceiro', sprite: 'ceifador', level: 5, xp: 75,
    hp: 95, w: 46, h: 100, speed: 85, chaseSpeed: 220, sight: 420, hearing: 180, wakeRange: 340, loseTime: 4,
    attack: { range: 74, windup: 0.4, active: 0.22, recover: 0.85, dmg: 18, lunge: 280, hitW: 90, hitH: 80, cooldown: 0.35 },
    flee: null, patrol: 150, stunMul: 0.6,
    drops: [],
  },
  aranha_ossos: {
    name: 'Aranha de Ossos', draw: 'chorador', sprite: 'aranha', level: 2, xp: 28,
    hp: 40, w: 60, h: 52, speed: 90, chaseSpeed: 240, sight: 360, hearing: 200, wakeRange: 300, loseTime: 3.5,
    attack: { range: 56, windup: 0.35, active: 0.18, recover: 0.7, dmg: 9, lunge: 300, hitW: 66, hitH: 50, cooldown: 0.3 },
    flee: { at: 0.3, time: 2 }, patrol: 160, stunMul: 1,
    drops: [],
  },
  soldado_fozag: {
    name: 'Soldado Fozag', draw: 'carniceiro', soldado: 'recruta', puppet: 'soldado', level: 4, xp: 50,
    hp: 64, w: 34, h: 92, speed: 70, chaseSpeed: 150, sight: 420, hearing: 200, wakeRange: 340, loseTime: 5,
    attack: { range: 62, windup: 0.5, active: 0.2, recover: 0.9, dmg: 12, lunge: 120, hitW: 70, hitH: 76, cooldown: 0.5 },
    flee: null, patrol: 100, stunMul: 0.8,
    drops: [],
  },
  mestre_fozag: {
    name: 'Mestre Fozag', draw: 'carniceiro', soldado: 'comandante', puppet: 'mestre', level: 6, xp: 90,
    hp: 110, w: 36, h: 100, speed: 75, chaseSpeed: 170, sight: 440, hearing: 220, wakeRange: 360, loseTime: 5,
    attack: { range: 68, windup: 0.45, active: 0.22, recover: 0.8, dmg: 16, lunge: 140, hitW: 78, hitH: 84, cooldown: 0.4 },
    flee: null, patrol: 90, stunMul: 0.6,
    drops: [],
  },
  comandante_fozag: {
    name: 'Comandante Fozag', draw: 'carniceiro', soldado: 'comandante', puppet: 'mestre', level: 9, xp: 320,
    hp: 420, w: 40, h: 104, speed: 80, chaseSpeed: 190, sight: 480, hearing: 240, wakeRange: 400, loseTime: 6,
    attack: { range: 72, windup: 0.5, active: 0.22, recover: 0.8, dmg: 22, lunge: 150, hitW: 82, hitH: 88, cooldown: 0.4 },
    flee: null, patrol: 90, stunMul: 0.25,
    drops: [],
  },
  escudeiro_fozag: {
    name: 'Escudeiro Fozag', draw: 'carniceiro', soldado: 'escudeiro', puppet: 'soldado', level: 5, xp: 70,
    hp: 110, w: 38, h: 96, speed: 62, chaseSpeed: 140, sight: 420, hearing: 200, wakeRange: 340, loseTime: 5,
    attack: { range: 64, windup: 0.6, active: 0.22, recover: 1.0, dmg: 13, lunge: 100, hitW: 72, hitH: 78, cooldown: 0.6 },
    flee: null, patrol: 90, stunMul: 0.4,
    drops: [],
  },
  lamina_fozag: {
    name: 'Lâmina Fozag', draw: 'carniceiro', soldado: 'lamina', puppet: 'soldado', level: 5, xp: 75,
    hp: 80, w: 34, h: 96, speed: 85, chaseSpeed: 210, sight: 420, hearing: 220, wakeRange: 360, loseTime: 5,
    attack: { range: 62, windup: 0.32, active: 0.2, recover: 0.6, dmg: 11, lunge: 170, hitW: 74, hitH: 76, cooldown: 0.3 },
    flee: null, patrol: 110, stunMul: 0.9,
    drops: [],
  },
  bruto_fozag: {
    name: 'Bruto Fozag', draw: 'carniceiro', soldado: 'bruto', puppet: 'soldado', level: 7, xp: 140,
    hp: 190, w: 46, h: 104, speed: 60, chaseSpeed: 150, sight: 420, hearing: 200, wakeRange: 360, loseTime: 5,
    attack: { range: 74, windup: 0.75, active: 0.25, recover: 1.1, dmg: 26, lunge: 130, hitW: 90, hitH: 90, cooldown: 0.6 },
    flee: null, patrol: 80, stunMul: 0.3,
    drops: [{ item: 'carne', chance: 0.5 }],
  },
  cavaleiro_fozag: {
    name: 'Cavaleiro Fozag', draw: 'carniceiro', soldado: 'cavaleiro', puppet: 'mestre', level: 10, xp: 360,
    hp: 380, w: 96, h: 150, speed: 80, chaseSpeed: 260, sight: 520, hearing: 240, wakeRange: 460, loseTime: 6,
    attack: { range: 100, windup: 0.8, active: 0.3, recover: 1.2, dmg: 30, lunge: 360, hitW: 130, hitH: 120, cooldown: 0.7 },
    flee: null, patrol: 100, stunMul: 0.2,
    drops: [],
  },
};

// ---------- Segundo lote de criaturas (folhas com animação de morte própria) ----------
// [sprite, nome, nível, xp, vida, vel., vel. perseguição, dano, preparo, ativo, recuo, alcance, avanço, largura, altura, flutuação, atordoamento, classe]
(function () {
  const T = [
    ['tecelao_gore', 'Tecelão de Carne', 5, 80, 120, 60, 170, 16, 0.55, 0.25, 0.9, 72, 180, 70, 92, 0, 0.6, 'elite'],
    ['rastejador', 'Rastejador', 3, 38, 62, 75, 200, 10, 0.4, 0.2, 0.7, 60, 220, 44, 92, 0, 1, 'comum'],
    ['rastejador_osso', 'Rastejador Ossudo', 4, 55, 90, 70, 210, 13, 0.45, 0.2, 0.75, 66, 230, 46, 94, 0, 0.9, 'comum'],
    ['casca_roxa', 'Casca Roxa', 7, 150, 210, 55, 190, 22, 0.7, 0.28, 1.0, 80, 200, 50, 100, 0, 0.3, 'subchefe'],
    ['coletivo', 'O Coletivo', 8, 260, 330, 45, 140, 26, 0.85, 0.3, 1.2, 90, 160, 70, 110, 0, 0.25, 'subchefe'],
    ['aranha_braco', 'Braços-Aranha', 6, 110, 150, 65, 200, 18, 0.5, 0.25, 0.9, 84, 240, 60, 108, 0, 0.5, 'elite'],
    ['dama_aranha', 'Dama Rastejante', 5, 85, 100, 80, 230, 14, 0.4, 0.2, 0.7, 70, 260, 56, 92, 0, 0.8, 'comum'],
    ['construto_lab', 'Construto de Laboratório', 6, 105, 130, 70, 200, 15, 0.5, 0.25, 0.8, 74, 200, 58, 80, 10, 0.6, 'elite'],
    ['mutante_lab', 'Mutante de Laboratório', 5, 70, 95, 80, 220, 13, 0.4, 0.2, 0.7, 66, 220, 54, 78, 0, 0.9, 'comum'],
    ['morcego_fungo', 'Morcego Fúngico', 4, 50, 60, 85, 240, 9, 0.4, 0.2, 0.7, 62, 200, 56, 74, 40, 1, 'comum'],
    ['inseto_umido', 'Mosca Úmida', 3, 34, 45, 90, 250, 8, 0.35, 0.2, 0.6, 58, 220, 50, 68, 36, 1, 'comum'],
    ['aranha_umida', 'Aranha Úmida', 4, 48, 80, 70, 210, 11, 0.45, 0.2, 0.8, 62, 210, 56, 70, 0, 0.9, 'comum'],
    ['demonio_umido', 'Demônio Úmido', 5, 72, 100, 65, 200, 14, 0.5, 0.22, 0.85, 68, 200, 56, 74, 0, 0.7, 'comum'],
    ['aracnideo_fungo', 'Aracnídeo Fúngico', 4, 52, 85, 70, 210, 11, 0.45, 0.2, 0.8, 62, 210, 56, 70, 0, 0.9, 'comum'],
    ['besta_voadora', 'Besta Alada do Deserto', 6, 100, 120, 80, 250, 16, 0.45, 0.22, 0.8, 74, 260, 62, 76, 30, 0.6, 'elite'],
    ['inseto_deserto', 'Vespa do Deserto', 3, 32, 40, 95, 260, 8, 0.35, 0.18, 0.6, 52, 240, 44, 60, 36, 1, 'comum'],
    ['criatura_voadora', 'Gárgula do Deserto', 7, 130, 140, 75, 240, 18, 0.5, 0.24, 0.9, 78, 250, 66, 80, 30, 0.5, 'elite'],
    ['fera_deserto', 'Fera das Dunas', 5, 78, 110, 75, 230, 14, 0.4, 0.22, 0.75, 70, 240, 60, 76, 0, 0.8, 'comum'],
  ];
  for (const [sp, name, lvl, xp, hp, spd, ch, dmg, wu, ac, rc, rg, lg, w, h, hv, sm, cls] of T) {
    V.ENEMIES[sp] = {
      name, draw: 'carniceiro', sprite: sp, level: lvl, xp, hp, w, h, speed: spd, chaseSpeed: ch, sight: 400, hearing: 190, wakeRange: 330, loseTime: 4.5,
      attack: { range: rg, windup: wu, active: ac, recover: rc, dmg, lunge: lg, hitW: rg + 12, hitH: h, cooldown: 0.4 },
      flee: null, patrol: 120, stunMul: sm, hover: hv, classe: cls, drops: cls === 'comum' ? [] : [{ item: 'carne', chance: 0.4 }],
    };
  }
  V.ENEMIES.leviata = {
    name: 'A Coisa na Água', draw: 'gestante', sprite: 'leviata', level: 6, xp: 150, hp: 190, w: 100, h: 84, speed: 50, chaseSpeed: 170, sight: 420, hearing: 200, wakeRange: 360, loseTime: 6,
    attack: { range: 90, windup: 0.7, active: 0.3, recover: 1.0, dmg: 20, lunge: 200, hitW: 104, hitH: 84, cooldown: 0.5 }, flee: null, patrol: 80, stunMul: 0.3, classe: 'subchefe', drops: [{ item: 'carne', chance: 1 }],
  };
})();

// ---- Cenário 13: Fera Marcada (variante da Fera das Dunas, marcada pelos Fozag para a caçada) ----
(function () {
  const b = V.ENEMIES.fera_deserto;
  V.ENEMIES.fera_marcada = Object.assign({}, b, {
    name: 'Fera Marcada', level: 10, xp: 260, hp: 360, w: Math.round(b.w * 1.2), h: Math.round(b.h * 1.2), speed: 90, chaseSpeed: 270, wakeRange: 380, classe: 'subchefe', stunMul: 0.3,
    attack: Object.assign({}, b.attack, { dmg: 24, hitW: b.attack.hitW + 14, hitH: Math.round(b.h * 1.2) }), drops: [{ item: 'carne', chance: 1 }],
  });
})();

(function () {
  Object.assign(V.ENEMIES, {
  // ---- Cenário 16: Coliseu Boamek (duelistas com Origami) ----
  elysia_onsep: {
    name: 'Elysia Onsep', draw: 'carniceiro', puppet: 'elysia', actor: 'elysia', ah: 96, level: 14, xp: 260, aura: 'runas',
    hp: 230, w: 34, h: 90, speed: 70, chaseSpeed: 150, sight: 700, hearing: 500, wakeRange: 600, loseTime: 8,
    attack: { range: 58, windup: 0.45, active: 0.2, recover: 0.8, dmg: 10, lunge: 60, hitW: 64, hitH: 70, cooldown: 0.6 },
    poise: 0.8, duelo: true, flee: null, patrol: 0, stunMul: 0.7, kite: 230,
    sp: [{ type: 'proj', first: 1.2, every: 2.4, min: 120, max: 520, windup: 0.55, speed: 380, dmg: 13 }, { type: 'proj', every: 3.2, min: 120, max: 520, windup: 0.35, speed: 560, dmg: 9 }],
    drops: [],
  },
  liam_vanires: {
    name: 'Liam Vanires', draw: 'carniceiro', puppet: 'liam', actor: 'liam', ah: 108, level: 16, xp: 340, aura: 'terra',
    hp: 520, w: 44, h: 112, speed: 60, chaseSpeed: 115, sight: 700, hearing: 500, wakeRange: 600, loseTime: 8,
    attack: { range: 88, windup: 0.75, active: 0.25, recover: 1.2, dmg: 19, lunge: 90, hitW: 100, hitH: 96, cooldown: 0.8 },
    duelo: true, flee: null, patrol: 0, stunMul: 0.15,
    sp: [{ type: 'quake', first: 3.5, every: 7.5, min: 110, max: 420, windup: 0.9, speed: 290, dmg: 15 }],
    drops: [],
  },
  gareth_aron: {
    name: 'Gareth Aron', draw: 'carniceiro', puppet: 'gareth', actor: 'gareth', ah: 112, level: 16, xp: 340, aura: 'raio',
    hp: 400, w: 42, h: 108, speed: 70, chaseSpeed: 140, sight: 700, hearing: 500, wakeRange: 600, loseTime: 8,
    attack: { range: 78, windup: 0.62, active: 0.22, recover: 1.0, dmg: 25, lunge: 110, hitW: 90, hitH: 90, cooldown: 0.6 },
    poise: 1, duelo: true, flee: null, patrol: 0, stunMul: 0.35,
    sp: [{ type: 'dash', first: 2.5, every: 5.5, min: 150, max: 440, windup: 0.55, speed: 780, dur: 0.28, dmg: 22 }],
    drops: [],
  },
  isis_boamek: {
    name: 'Isis Boamek', draw: 'carniceiro', puppet: 'isis', actor: 'isis', ah: 96, level: 17, xp: 380, aura: 'veneno', poison: 4, armaFases: [{ above: 0.66, req: 'sword', nome: 'katana (espada)' }, { above: 0.33, req: 'dagger', nome: 'adaga' }, { above: 0, req: null, nome: 'mãos vazias' }],
    hp: 320, w: 34, h: 92, speed: 90, chaseSpeed: 230, sight: 700, hearing: 500, wakeRange: 600, loseTime: 8,
    attack: { range: 56, windup: 0.28, active: 0.18, recover: 0.5, dmg: 11, lunge: 120, hitW: 62, hitH: 66, cooldown: 0.3 },
    poise: 1, duelo: true, flee: null, patrol: 0, stunMul: 0.5,
    sp: [{ type: 'tele', first: 2, every: 4, min: 110, max: 420, windup: 0.5, fast: 0.15 }],
    drops: [],
  },
  draven_boamek: {
    name: 'Draven Boamek', draw: 'carniceiro', puppet: 'draven', actor: 'draven', ah: 118, level: 17, xp: 420, aura: 'sombra',
    hp: 640, w: 36, h: 106, speed: 100, chaseSpeed: 260, sight: 700, hearing: 500, wakeRange: 600, loseTime: 8,
    attack: { range: 56, windup: 0.2, active: 0.16, recover: 0.36, dmg: 17, lunge: 140, hitW: 62, hitH: 70, cooldown: 0.22 },
    poise: 1.2, duelo: true, flee: null, patrol: 0, stunMul: 0.5,
    sp: [{ type: 'tele', first: 1.5, every: 2.8, min: 100, max: 440, windup: 0.32, fast: 0.08 }],
    drops: [],
  },
  // ---- Cenário 13: Blade Fozag, oponente da Prova da Lâmina (pedido do autor); duas lâminas curtas ----
  blade_fozag: {
    name: 'Blade Fozag', draw: 'carniceiro', puppet: 'blade', actor: 'blade', ah: 100, level: 11, xp: 160,
    hp: 170, w: 34, h: 96, speed: 95, chaseSpeed: 205, sight: 700, hearing: 500, wakeRange: 600, loseTime: 8,
    attack: { range: 60, windup: 0.3, active: 0.18, recover: 0.55, dmg: 12, lunge: 150, hitW: 66, hitH: 74, cooldown: 0.3 },
    poise: 0.9, duelo: true, rende: true, flee: null, patrol: 0, stunMul: 0.6,
    sp: [{ type: 'dash', first: 2.5, every: 5, min: 140, max: 380, windup: 0.4, speed: 640, dur: 0.24, dmg: 14 }],
    drops: [],
  },
  kael_koani: {
    name: 'Kael Koani', draw: 'carniceiro', puppet: 'kael', actor: 'kael', ah: 104, level: 18, xp: 900, aura: 'trevas',
    hp: 1000, w: 36, h: 98, speed: 90, chaseSpeed: 215, sight: 800, hearing: 600, wakeRange: 700, loseTime: 10,
    attack: { range: 92, windup: 0.35, active: 0.2, recover: 0.55, dmg: 26, lunge: 110, hitW: 104, hitH: 80, cooldown: 0.35 },
    poise: 1.5, duelo: true, flee: null, patrol: 0, stunMul: 0.3, parry: 3.5,
    sp: [{ type: 'proj', first: 1.5, every: 3, min: 140, max: 520, windup: 0.5, speed: 430, dmg: 20 }, { type: 'tele', every: 4, min: 120, max: 420, windup: 0.45, fast: 0.1 }],
    phase: { at: 0.5, event: 'kael_fase' },
    drops: [],
  },
  });
})();

// ---- Chefes gigantes (como no Blasphemous): o chefe monstruoso ocupa boa parte da tela ----
// Sprite recortado de novo da folha original em tamanho de chefe (tools/chefes.py). Corpo, alcance e
// golpe crescem junto com o desenho; o gigante anda mais devagar e anuncia mais o golpe (dá para ler e
// fugir), mas alcança longe. 'ritmo' desacelera a passada para o pé não deslizar.
// Chefes humanos (Comandante, Blade, Kael, lutadores do Coliseu) continuam do tamanho de gente: cânone.
(function () {
  const G = (k, o) => { V.ENEMIES[k] = Object.assign({}, V.ENEMIES[k], o, { gigante: true, chefe: true, attack: Object.assign({}, V.ENEMIES[k].attack, o.attack) }); };
  G('colosso', { titulo: 'O Alfa', sprite: 'colosso_chefe', w: 150, h: 296, speed: 45, chaseSpeed: 120, ritmo: 0.55,
    attack: { range: 175, windup: 1.0, active: 0.32, recover: 1.35, lunge: 220, hitW: 215, hitH: 230, cooldown: 0.7 } });
  G('coletivo', { sprite: 'coletivo_chefe', w: 130, h: 300, speed: 40, chaseSpeed: 115, ritmo: 0.55,
    attack: { range: 165, windup: 1.0, active: 0.3, recover: 1.3, lunge: 150, hitW: 200, hitH: 260, cooldown: 0.7 } });
  G('casca_roxa', { titulo: 'Guardião das Ruínas', sprite: 'casca_roxa_chefe', w: 120, h: 290, speed: 45, chaseSpeed: 160, ritmo: 0.6,
    attack: { range: 160, windup: 0.85, active: 0.28, recover: 1.1, lunge: 190, hitW: 190, hitH: 250, cooldown: 0.6 } });
  G('leviata', { sprite: 'leviata_chefe', w: 190, h: 200, ritmo: 0.65,
    attack: { range: 165, windup: 0.8, active: 0.3, recover: 1.1, lunge: 200, hitW: 210, hitH: 190, cooldown: 0.6 } });
  G('fera_marcada', { sprite: 'fera_deserto_chefe', w: 150, h: 200, chaseSpeed: 240, ritmo: 0.7,
    attack: { range: 150, windup: 0.6, active: 0.25, recover: 0.85, lunge: 260, hitW: 185, hitH: 190, cooldown: 0.5 } });
})();

// ---- Sentidos predatórios (src/predador.js, Operação 11/11) ----
// Toda criatura que mora numa sala nasce caçando: anda, fareja e procura gente. Cada espécie usa os
// sentidos que o corpo dela sugere (não há categoria inventada só para preencher tabela):
//   via       sentidos usados, na ordem em que confia: 'olfato' (segue os pontos do rastro de Zero),
//             'audicao' (passos, corrida, golpes, aterrissagens), 'vibracao' (passos no chão, de perto),
//             'visao' (já existia: def.sight)
//   faro      raio (px) em que acha um ponto do rastro; memoria: idade máxima (s) do rastro que ainda sente
//   ouvido    multiplica o alcance do barulho que Zero faz; vibra: raio do tremor sentido pelas patas
//   territorio  raio em que a criatura "sabe" que há presa por perto e puxa a ronda para lá (sem atacar)
//   persiste  quantos segundos a mais ela insiste depois de perder qualquer sinal
//   passada   chão percorrido (px) por ciclo de andar: a animação acompanha a velocidade real
//   estilo    'rastreador' (segue o rastro), 'ouvinte' (vira para o som e corre), 'emboscada' (ronda curta,
//             perto do chão, e bote longo), 'patrulha' (ronda larga e agressiva, procura qualquer humano)
V.SENTIDOS = {
  lobo_demonio:    { via: ['olfato', 'audicao'], faro: 520, memoria: 40, ouvido: 1.2, territorio: 1300, persiste: 6, passada: 120, estilo: 'rastreador' },
  carniceiro:      { via: ['audicao', 'olfato'], faro: 300, memoria: 20, ouvido: 1.5, territorio: 1000, persiste: 4, passada: 105, estilo: 'ouvinte' },      // cérebro exposto: ouve tudo
  chorador:        { via: ['audicao'], ouvido: 1.6, territorio: 900, persiste: 3, passada: 90, estilo: 'ouvinte' },                                        // rostos que gritam: caçam pelo eco
  tecela:          { via: ['vibracao', 'olfato'], vibra: 520, faro: 300, memoria: 25, territorio: 900, persiste: 4, passada: 110, estilo: 'emboscada' },
  gestante:        { via: ['olfato', 'audicao'], faro: 440, memoria: 45, ouvido: 0.9, territorio: 1000, persiste: 6, passada: 125, estilo: 'rastreador' },
  coisa_agua:      { via: ['vibracao', 'audicao'], vibra: 600, ouvido: 1.2, territorio: 900, persiste: 5, passada: 130, estilo: 'emboscada' },
  colosso:         { via: ['olfato', 'audicao'], faro: 500, memoria: 40, ouvido: 1.1, territorio: 1400, persiste: 8, passada: 150, estilo: 'rastreador' },
  descarnado:      { via: ['olfato', 'audicao'], faro: 420, memoria: 35, ouvido: 1.0, territorio: 1000, persiste: 5, passada: 100, estilo: 'rastreador', sangue: 1.6 },   // fareja sangue
  ceifador:        { via: ['audicao', 'olfato'], faro: 360, memoria: 30, ouvido: 1.4, territorio: 1500, persiste: 9, passada: 115, estilo: 'patrulha' },   // o caçador mais teimoso
  aranha_ossos:    { via: ['vibracao', 'audicao'], vibra: 480, ouvido: 0.9, territorio: 900, persiste: 3, passada: 70, estilo: 'emboscada' },
  tecelao_gore:    { via: ['vibracao', 'olfato'], vibra: 500, faro: 320, memoria: 25, territorio: 1000, persiste: 4, passada: 80, estilo: 'emboscada' },
  rastejador:      { via: ['olfato', 'audicao'], faro: 480, memoria: 35, ouvido: 1.1, territorio: 1100, persiste: 6, passada: 95, estilo: 'rastreador' },
  rastejador_osso: { via: ['olfato', 'audicao'], faro: 460, memoria: 35, ouvido: 1.0, territorio: 1100, persiste: 6, passada: 95, estilo: 'rastreador' },
  aranha_braco:    { via: ['vibracao', 'audicao'], vibra: 520, ouvido: 1.1, territorio: 1200, persiste: 6, passada: 105, estilo: 'patrulha' },
  dama_aranha:     { via: ['vibracao', 'olfato'], vibra: 500, faro: 340, memoria: 25, territorio: 1000, persiste: 4, passada: 95, estilo: 'emboscada' },
  construto_lab:   { via: ['audicao'], ouvido: 1.5, territorio: 1100, persiste: 5, passada: 90, estilo: 'patrulha' },
  mutante_lab:     { via: ['olfato', 'audicao'], faro: 420, memoria: 30, ouvido: 1.0, territorio: 1000, persiste: 5, passada: 80, estilo: 'rastreador' },
  morcego_fungo:   { via: ['audicao'], ouvido: 1.8, territorio: 1000, persiste: 3, passada: 0, estilo: 'ouvinte' },                                       // cego: eco
  inseto_umido:    { via: ['olfato'], faro: 380, memoria: 25, territorio: 900, persiste: 3, passada: 0, estilo: 'patrulha' },
  aranha_umida:    { via: ['vibracao'], vibra: 480, territorio: 900, persiste: 3, passada: 75, estilo: 'emboscada' },
  demonio_umido:   { via: ['olfato', 'audicao'], faro: 400, memoria: 30, ouvido: 1.0, territorio: 1000, persiste: 4, passada: 80, estilo: 'rastreador' },
  aracnideo_fungo: { via: ['vibracao', 'olfato'], vibra: 460, faro: 300, memoria: 20, territorio: 900, persiste: 3, passada: 75, estilo: 'emboscada' },
  besta_voadora:   { via: ['audicao', 'olfato'], faro: 360, memoria: 25, ouvido: 1.3, territorio: 1300, persiste: 5, passada: 0, estilo: 'patrulha' },
  inseto_deserto:  { via: ['audicao'], ouvido: 1.3, territorio: 1000, persiste: 3, passada: 0, estilo: 'patrulha' },
  criatura_voadora:{ via: ['audicao', 'olfato'], faro: 340, memoria: 25, ouvido: 1.3, territorio: 1300, persiste: 5, passada: 0, estilo: 'patrulha' },
  fera_deserto:    { via: ['olfato', 'audicao'], faro: 560, memoria: 45, ouvido: 1.1, territorio: 1500, persiste: 8, passada: 135, estilo: 'rastreador' },
  fera_marcada:    { via: ['olfato', 'audicao'], faro: 640, memoria: 60, ouvido: 1.2, territorio: 1800, persiste: 10, passada: 150, estilo: 'rastreador' },
  leviata:         { via: ['vibracao', 'audicao'], vibra: 600, ouvido: 1.2, territorio: 900, persiste: 5, passada: 130, estilo: 'emboscada' },
};

// ---- Torre de Caça (Equipe E, 12/11/2026; docs/AUDITORIA_TORRE.md) ----
// Variantes de nível das criaturas que já existem, sem arte nova: mesma folha, mesmo ataque e mesmos
// sentidos da espécie; vida, dano e XP próprios pela faixa da região. Fórmulas tiradas da auditoria das
// criaturas comuns do jogo (vida ~20 por nível, dano ~2,6 por nível + 2, XP ~14 por nível) e multiplicadas
// pela categoria. Elite, raro e chefe ganham um tom (filtro sobre a folha, desenhado de cópia em cache).
// tcCat: comum | resistente | especial | raro | elite | chefe. tcReg: região (1..7). Ids com prefixo tc<n>_.
(function () {
  const CAT = {
    comum:      { hp: 1,   dmg: 1,    xp: 1,   resp: 2 },
    resistente: { hp: 1.6, dmg: 1.05, xp: 1.3, resp: 2, stun: 0.6 },
    especial:   { hp: 1.2, dmg: 1.1,  xp: 1.5, resp: 3 },
    raro:       { hp: 1.5, dmg: 1.15, xp: 2.2, resp: 6, tom: 'hue-rotate(150deg) saturate(1.25)' },
    elite:      { hp: 2.4, dmg: 1.3,  xp: 3.2, resp: 4, stun: 0.45, tom: 'sepia(0.35) saturate(1.9) hue-rotate(-18deg) brightness(1.12)' },
    chefe:      { hp: 4.5, dmg: 1.45, xp: 8,   resp: 8, stun: 0.2, tom: 'saturate(1.35) contrast(1.2) brightness(0.88)' },
  };
  const V_ = (id, base, nivel, cat, reg, nome, extra) => {
    const b = V.ENEMIES[base]; if (!b) return;
    const c = CAT[cat];
    const d = Object.assign({}, b, {
      name: nome, level: nivel, hp: Math.round(20 * nivel * c.hp), xp: Math.round(14 * nivel * c.xp),
      attack: Object.assign({}, b.attack, { dmg: Math.round((2.6 * nivel + 2) * c.dmg) }),
      stunMul: (b.stunMul || 1) * (c.stun || 1), respawnH: c.resp, drops: [],
      chefe: false, titulo: null, unico: false, tcCat: cat, tcReg: reg, tcBase: base, tom: c.tom || null,
    }, extra || {});
    if (cat === 'elite' || cat === 'chefe') d.classe = 'subchefe';      // fichas de economia já existentes: liga por abate
    V.ENEMIES[id] = d;
    if (V.SENTIDOS && V.SENTIDOS[base]) V.SENTIDOS[id] = V.SENTIDOS[base];
  };
  // R1 Dunas do Descarte (6–9)
  V_('tc1_fera', 'fera_deserto', 6, 'comum', 1, 'Fera das Dunas');
  V_('tc1_vespa', 'inseto_deserto', 6, 'comum', 1, 'Vespa do Deserto');
  V_('tc1_carniceiro', 'carniceiro', 7, 'resistente', 1, 'Carniceiro do Descarte');
  V_('tc1_aranha', 'aranha_ossos', 7, 'especial', 1, 'Aranha de Ossos Peçonhenta', { poison: 4 });
  V_('tc1_besta', 'besta_voadora', 9, 'raro', 1, 'Besta Alada Albina');
  V_('tc1_elite', 'fera_deserto', 9, 'elite', 1, 'Fera das Dunas (elite)');
  V_('tc1_chefe', 'fera_marcada', 10, 'chefe', 1, 'Matriarca das Dunas', { gigante: true });
  // R2 Toca Funda (8–11)
  V_('tc2_aranha', 'aranha_umida', 8, 'comum', 2, 'Aranha Úmida');
  V_('tc2_morcego', 'morcego_fungo', 8, 'comum', 2, 'Morcego Fúngico');
  V_('tc2_demonio', 'demonio_umido', 9, 'resistente', 2, 'Demônio Úmido da Toca');
  V_('tc2_tecela', 'tecela', 10, 'especial', 2, 'Tecelã Peçonhenta', { poison: 4 });
  V_('tc2_aracnideo', 'aracnideo_fungo', 10, 'raro', 2, 'Aracnídeo de Esporo Claro');
  V_('tc2_elite', 'tecelao_gore', 11, 'elite', 2, 'Tecelão de Carne (elite)');
  V_('tc2_chefe', 'tecela', 12, 'chefe', 2, 'Tecelã-Mãe');
  // R3 Oásis Podre (11–14)
  V_('tc3_mosca', 'inseto_umido', 11, 'comum', 3, 'Mosca do Lodo');
  V_('tc3_rastejador', 'rastejador', 11, 'comum', 3, 'Rastejador do Lodo');
  V_('tc3_gestante', 'gestante', 12, 'resistente', 3, 'Gestante do Oásis');
  V_('tc3_aranha', 'aranha_umida', 13, 'especial', 3, 'Aranha Ácida', { poison: 5 });
  V_('tc3_morcego', 'morcego_fungo', 13, 'raro', 3, 'Morcego Branco do Lodo');
  V_('tc3_elite', 'demonio_umido', 14, 'elite', 3, 'Demônio do Lodo (elite)');
  V_('tc3_chefe', 'leviata', 15, 'chefe', 3, 'A Coisa do Oásis', { gigante: true });
  // R4 Ruínas Soterradas (13–16)
  V_('tc4_descarnado', 'descarnado', 13, 'comum', 4, 'Descarnado das Ruínas');
  V_('tc4_chorador', 'chorador', 13, 'comum', 4, 'Chorador das Ruínas');
  V_('tc4_rastejador', 'rastejador_osso', 14, 'resistente', 4, 'Rastejador Ossudo Antigo');
  V_('tc4_ceifador', 'ceifador', 15, 'especial', 4, 'Ceifador das Ruínas');
  V_('tc4_gargula', 'criatura_voadora', 16, 'raro', 4, 'Gárgula de Pedra Velha');
  V_('tc4_elite', 'ceifador', 16, 'elite', 4, 'Ceifador de Garras (elite)');
  V_('tc4_chefe', 'aranha_braco', 18, 'chefe', 4, 'Braços-Aranha Rainha');
  // R5 Fenda dos Ventos (16–20)
  V_('tc5_besta', 'besta_voadora', 16, 'comum', 5, 'Besta Alada dos Penhascos');
  V_('tc5_rastejador', 'rastejador_osso', 17, 'comum', 5, 'Rastejador dos Penhascos');
  V_('tc5_carniceiro', 'carniceiro', 18, 'resistente', 5, 'Carniceiro dos Penhascos');
  V_('tc5_gargula', 'criatura_voadora', 19, 'especial', 5, 'Gárgula dos Ventos');
  V_('tc5_dama', 'dama_aranha', 19, 'raro', 5, 'Dama Rastejante Cinzenta');
  V_('tc5_elite', 'fera_deserto', 20, 'elite', 5, 'Fera dos Penhascos (elite)');
  V_('tc5_chefe', 'criatura_voadora', 22, 'chefe', 5, 'Gárgula-Matriarca');
  // R6 Fosso Corrompido (19–24)
  V_('tc6_mutante', 'mutante_lab', 19, 'comum', 6, 'Mutante do Fosso');
  V_('tc6_rastejador', 'rastejador', 20, 'comum', 6, 'Rastejador do Fosso');
  V_('tc6_gestante', 'gestante', 21, 'resistente', 6, 'Gestante Corrompida');
  V_('tc6_construto', 'construto_lab', 22, 'especial', 6, 'Construto Descartado');
  V_('tc6_tecelao', 'tecelao_gore', 23, 'raro', 6, 'Tecelão Pálido');
  V_('tc6_elite', 'mutante_lab', 24, 'elite', 6, 'Mutante do Fosso (elite)');
  V_('tc6_chefe', 'colosso', 25, 'chefe', 6, 'Colosso do Fosso', { gigante: true });
  // R7 Coração da Torre (24–30)
  V_('tc7_descarnado', 'descarnado', 24, 'comum', 7, 'Descarnado do Coração');
  V_('tc7_ceifador', 'ceifador', 25, 'comum', 7, 'Ceifador do Coração');
  V_('tc7_aranha', 'aranha_braco', 26, 'resistente', 7, 'Braços-Aranha do Coração');
  V_('tc7_dama', 'dama_aranha', 27, 'especial', 7, 'Dama Rastejante Venenosa', { poison: 6 });
  V_('tc7_besta', 'besta_voadora', 28, 'raro', 7, 'Besta Alada Negra');
  V_('tc7_elite', 'ceifador', 29, 'elite', 7, 'Ceifador do Coração (elite)');
  V_('tc7_chefe', 'coletivo', 30, 'chefe', 7, 'O Coletivo Desperto', { gigante: true });
  V.TORRE_CATEGORIAS = CAT;
})();
