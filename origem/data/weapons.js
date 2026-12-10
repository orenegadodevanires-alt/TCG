window.V = window.V || {};
// Adagas e espadas. Zero tem treinamento brutal desde criança: o requisito de nível
// representa condição física/peso/exigência da arma, nunca "aprender a usar".
// Campos: kind (dagger|sword|improvised), minLevel, dmg, reach (px), fps (velocidade do ataque),
// dur (durabilidade), hh (altura da hitbox), push, stun, rarity, color/len (aparência procedural).
V.WEAPONS = {
  osso_afiado: { name: 'Osso Afiado', kind: 'improvised', minLevel: 1, dmg: 8, reach: 44, fps: 22, dur: 14, hh: 34, push: 120, stun: 0.22, rarity: 'comum', color: '#d8d0bc', len: 30,
    desc: 'Um osso lascado. Curto e rápido; racha com o uso.' },
  adaga_descarte: { name: 'Adaga de Descarte', kind: 'dagger', minLevel: 2, dmg: 11, reach: 48, fps: 25, dur: 30, hh: 34, push: 110, stun: 0.2, rarity: 'comum', color: '#a9a39a', len: 34,
    desc: 'Lâmina curta de refugo Fozag. Leve e eficiente em golpes curtos.' },
  faca_deserto: { name: 'Desert Knife', kind: 'dagger', minLevel: 3, dmg: 14, reach: 52, fps: 26, dur: 45, hh: 34, push: 120, stun: 0.2, rarity: 'incomum', color: '#c9b27a', len: 38,
    desc: 'Faca do deserto. Equilibra velocidade e corte.' },
  katares_rayden: { name: 'Katares de Rayden', kind: 'dagger', minLevel: 4, dmg: 16, reach: 42, fps: 30, dur: 60, hh: 36, push: 90, stun: 0.16, rarity: 'especial', color: '#cfd3d6', len: 28,
    desc: 'As armas de Rayden. Muito rápidas, alcance mínimo.' },
  katana_ossos: { name: 'Katana de Ossos', kind: 'sword', minLevel: 3, dmg: 18, reach: 70, fps: 17, dur: 45, hh: 44, push: 190, stun: 0.3, rarity: 'incomum', color: '#e6dfcc', len: 62,
    desc: 'Feita de ossos coletados. Mais alcance, recuperação lenta.' },
  espada_ferro: { name: 'Espada de Ferro Velho', kind: 'sword', minLevel: 5, dmg: 24, reach: 72, fps: 16, dur: 55, hh: 44, push: 210, stun: 0.32, rarity: 'comum', color: '#8e8b86', len: 64,
    desc: 'Pesada e simples. Exige condição física.' },
  katana_rubi: { name: 'Katana Rubi', kind: 'sword', minLevel: 6, dmg: 30, reach: 78, fps: 18, dur: 80, hh: 46, push: 230, stun: 0.34, rarity: 'rara', color: '#d6334a', len: 70,
    desc: 'Lâmina rubra. Segure L para defender (reduz 85% pela frente). Pode quebrar.', guard: true },
  adaga_garra: { name: 'Adaga de Garra', kind: 'dagger', minLevel: 8, dmg: 22, reach: 50, fps: 28, dur: 70, hh: 36, push: 130, stun: 0.2, rarity: 'incomum', color: '#bdb59c', len: 36,
    desc: 'Feita de garra de criatura. Rápida e letal.' },
  espada_guarda: { name: 'Espada da Guarda Fozag', kind: 'sword', minLevel: 11, dmg: 38, reach: 76, fps: 15, dur: 100, hh: 46, push: 250, stun: 0.36, rarity: 'rara', color: '#6f7480', len: 68,
    desc: 'Arma de soldado Fozag. Pesada e precisa.' },
  adaga_sombra: { name: 'Adaga Fozag', kind: 'dagger', minLevel: 13, dmg: 30, reach: 54, fps: 29, dur: 90, hh: 36, push: 130, stun: 0.18, rarity: 'rara', color: '#4a4f66', len: 38,
    desc: 'Lâmina escura do clã. Rápida, com alcance bom para adaga.' },
  lamina_coliseu: { name: 'Lâmina do Coliseu', kind: 'sword', minLevel: 16, dmg: 48, reach: 82, fps: 16, dur: 140, hh: 48, push: 270, stun: 0.38, rarity: 'especial', color: '#b8442c', len: 74,
    desc: 'Espada de arena. Exige corpo e fôlego de veterano.' },
};

// Item (comida, chave, documento...) ou arma pelo id
V.itemDef = function (id) { return V.WEAPONS[id] ? Object.assign({ type: 'weapon' }, V.WEAPONS[id]) : V.ITEMS[id]; };
V.isWeapon = (id) => !!V.WEAPONS[id];
