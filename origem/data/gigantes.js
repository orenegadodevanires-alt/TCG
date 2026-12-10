window.V = window.V || {};
// Chefes gigantes novos (folhas Boss-01..6 do autor, 12/11/2026), no rumo do Blasphemous: ocupam boa parte
// da tela, telegrafam cada golpe pela própria animação e abrem janelas curtas de punição.
// Desenho e carregamento: src/gigantes.js. Recorte: tools/chefes_gigantes.py -> V.GIGANTES_ATLAS.
//
// Onde cada um entrou (os nomes do cânone ficam; muda o corpo):
//   centopeia -> leviata      "A Coisa na Água"       Cisterna (Cap. 6)
//   tecelao   -> tecelao_carne "Tecelão de Carne"     Ninho (Cap. 7; antes era elite, agora guarda a Katana Rubi como chefe)
//   alfa      -> colosso      "O Alfa"                Câmara do Alfa (Cap. 7)
//   guardiao  -> casca_roxa   "Guardião das Ruínas"   Arena do Guardião (Cap. 9)
//   marcada   -> fera_marcada "Fera Marcada"          Território da Fera Marcada (Cap. 13)
//   raiz      -> raiz_necrotica "A Raiz Necrótica"    Torre de Caça, região 7 (no lugar do Coletivo Desperto)
//   O Coletivo vira mini chefe (Cela Aberta), menor (sem estourar os pixels da folha) e sem barra de chefe.
//
// Golpe básico: gigGolpe { anim, q: [fim do preparo, fim do golpe] } em fração dos quadros da animação.
// Especiais: campo 'anim' e 'q' (mesmas frações para preparo/execução/recuperação).
// Renascer: horário fixo do dia (renasce: hora do jogo) depois da primeira vitória; ver src/gigantes.js.
(function (V) {
  'use strict';
  const E = V.ENEMIES, ESP = V.ESPECIAIS, DE = V.ESPECIAIS_DE;
  const F = (vida, esp, o) => Object.assign({ vida, esp }, o || {});

  // ---------------- corpos ----------------
  // vida/dano base (o MVP de data/chefes.js multiplica: chefe ×2,2 de vida e ×1,35 de dano)
  const CORPOS = {
    leviata: { gig: 'centopeia', name: 'A Coisa na Água', level: 8, xp: 420, hp: 330, w: 250, h: 220, speed: 55, chaseSpeed: 150,
      attack: { range: 190, windup: 0.75, active: 0.3, recover: 0.95, dmg: 22, lunge: 120, hitW: 270, hitH: 220, cooldown: 0.65 },
      gigGolpe: { anim: 'foices', q: [0.3, 0.62] }, stunMul: 0.15, renasce: 3 },
    tecelao_carne: { gig: 'tecelao', name: 'Tecelão de Carne', titulo: 'Tecelão de Carne', level: 8, xp: 450, hp: 260, w: 160, h: 320, speed: 50, chaseSpeed: 140,
      attack: { range: 175, windup: 0.6, active: 0.35, recover: 0.85, dmg: 18, lunge: 140, hitW: 240, hitH: 280, cooldown: 0.55 },
      gigGolpe: { anim: 'cortes', q: [0.22, 0.7] }, stunMul: 0.2, renasce: 0, sprite: null, draw: 'chorador' },
    colosso: { gig: 'alfa', name: 'O Alfa', titulo: 'O Alfa', level: 9, xp: 500, hp: 350, w: 230, h: 250, speed: 60, chaseSpeed: 170,
      attack: { range: 185, windup: 0.7, active: 0.3, recover: 0.9, dmg: 24, lunge: 160, hitW: 260, hitH: 240, cooldown: 0.6 },
      gigGolpe: { anim: 'garras', q: [0.38, 0.62] }, stunMul: 0.15, renasce: 21 },
    casca_roxa: { gig: 'guardiao', name: 'Guardião das Ruínas', titulo: 'Guardião das Ruínas', level: 10, xp: 600, hp: 370, w: 170, h: 330, speed: 55, chaseSpeed: 160,
      attack: { range: 200, windup: 0.65, active: 0.3, recover: 0.85, dmg: 24, lunge: 150, hitW: 300, hitH: 300, cooldown: 0.6 },
      gigGolpe: { anim: 'cruz', q: [0.12, 0.32] }, stunMul: 0.15, renasce: 12 },
    fera_marcada: { gig: 'marcada', name: 'Fera Marcada', titulo: 'Fera Marcada', level: 13, xp: 800, hp: 430, w: 200, h: 300, speed: 80, chaseSpeed: 230,
      attack: { range: 220, windup: 0.6, active: 0.3, recover: 0.8, dmg: 24, lunge: 380, hitW: 260, hitH: 260, cooldown: 0.55 },
      gigGolpe: { anim: 'rasante', q: [0.2, 0.42] }, stunMul: 0.15, renasce: 18 },
    raiz_necrotica: { gig: 'raiz', name: 'A Raiz Necrótica', titulo: 'A Raiz Necrótica', level: 30, xp: 3400, hp: 2700, w: 170, h: 330, speed: 60, chaseSpeed: 170,
      attack: { range: 190, windup: 0.6, active: 0.55, recover: 0.8, dmg: 80, lunge: 150, hitW: 280, hitH: 300, cooldown: 0.5 },
      gigGolpe: { anim: 'frenesi', q: [0.2, 0.75] }, stunMul: 0.12, renasce: 0, draw: 'chorador' },
  };
  for (const k in CORPOS) {
    const c = CORPOS[k], base = E[k] || E.casca_roxa;
    E[k] = Object.assign({}, base, c, {
      sprite: 'gig:' + c.gig, gigante: true, chefe: true, hover: 0, classe: 'subchefe', noFlinch: true,
      attack: Object.assign({}, base.attack, c.attack), sight: 620, hearing: 360, wakeRange: 520, loseTime: 30, flee: null,
      drops: [],
    });
    if (V.SENTIDOS && !V.SENTIDOS[k]) V.SENTIDOS[k] = { via: ['audicao', 'vibracao'], vibra: 600, ouvido: 1.4, territorio: 1600, persiste: 30, passada: 150, estilo: 'rastreador' };
  }
  E.raiz_necrotica.chefe = false;       // só na Torre (variante tc7_chefe); a luta da Torre segue as regras dela

  // ---------------- O Coletivo: mini chefe ----------------
  // a folha original tem ~167 px de altura: a 300 px estourava; agora ~190 px (tools/chefes.py, alvo 190)
  if (E.coletivo) {
    const c = E.coletivo;
    E.coletivo = Object.assign({}, c, { w: 84, h: 186, gigante: false, chefe: false, mini: true, titulo: null, name: 'O Coletivo (mini chefe)',
      hp: 520, level: 8, classe: 'subchefe', stunMul: 0.35, speed: 55, chaseSpeed: 150,
      attack: Object.assign({}, c.attack, { range: 120, hitW: 140, hitH: 170, lunge: 140, windup: 0.7 }) });
  }

  // ---------------- especiais ----------------
  const add = (id, o) => { ESP[id] = Object.assign({ copiavel: false, janela: [0, 0], custo: 0 }, o); };

  // A Coisa na Água (centopeia do vazio)
  add('cauda_empala', { nome: 'Cauda Empaladora', dono: 'leviata', anim: 'cauda', q: [0.3, 0.55],
    prep: 0.95, exec: 0.35, rec: 1.0, vuln: 1.3, alcance: [140, 470], recarga: 6, peso: 3, armadura: true, som: { prep: 'growl', exec: 'bite' },
    acoes: [{ em: 0.95, faz: 'golpe', w: 470, h: 120, ativo: 0.25, dano: 26, knock: 420, derruba: true }] });
  add('nucleo_vazio', { nome: 'Onda do Núcleo', dono: 'leviata', anim: 'nucleo', q: [0.3, 0.62],
    prep: 0.85, exec: 0.5, rec: 1.1, vuln: 1.5, alcance: [0, 760], recarga: 8, peso: 2, armadura: true, som: { prep: 'esp_carga', exec: 'esp_sombra' },
    acoes: [
      { em: 0.0, faz: 'area', alvos: 'volta', dist: 120, aviso: 0.85, ativo: 0.25, sprite: 'void_explosao', esc: 2.0, cor: '150,70,220', dano: 18, knock: 360, up: -360, tremor: 0.6 },
      { em: 0.9, faz: 'onda', ambos: true, sprite: 'sombra_chamas_chao', esc: 1.2, vel: 360, alcance: 700, dano: 14, cor: '150,70,220' },
    ] });
  add('mare_negra', { nome: 'Maré Negra', dono: 'leviata', tipo: 'combo', seq: ['nucleo_vazio', 'cauda_empala'], pausa: 0.3, alcance: [140, 600], recarga: 13, peso: 2 });
  DE.leviata = { gap: 1.7, fases: [F(1, ['cauda_empala', 'nucleo_vazio']), F(0.5, ['cauda_empala', 'nucleo_vazio', 'mare_negra'], { recargaMul: 0.8, aviso: 'A Coisa sobe da água escura. O núcleo pulsa.' })] };

  // Tecelão de Carne (aranha-centauro)
  add('casulo_carne', { nome: 'Casulo de Carne', dono: 'tecelao_carne', anim: 'teia', q: [0.15, 0.4],
    prep: 0.55, exec: 0.45, rec: 1.1, vuln: 1.2, alcance: [100, 420], recarga: 7, peso: 3, som: { prep: 'growl', exec: 'bite' },
    acoes: [
      { em: 0.55, faz: 'golpe', w: 400, h: 260, ativo: 0.3, dano: 14, knock: 120, atordoa: true },
      { em: 0.6, faz: 'zona', alvos: 'zero', dur: 3.5, tick: 0.7, lento: 0.55, sprite: 'sombra_tentaculos_massa', esc: 1.3, cor: '210,150,130', dano: 4 },
    ] });
  add('descida_tecelao', { nome: 'Descida do Teto', dono: 'tecelao_carne', anim: 'escala', q: [0.6, 0.85],
    prep: 0.8, exec: 0.7, rec: 0.9, vuln: 1.6, alcance: [40, 620], recarga: 8, peso: 2, armadura: true, som: { prep: 'growl', exec: 'esp_terra' },
    acoes: [
      { em: 0.0, faz: 'area', alvos: 'zero', segue: 0.6, aviso: 1.3, ativo: 0.22, sprite: 'terra_rachadura', esc: 2.2, cor: '210,150,130', dano: 24, knock: 340, up: -360, tremor: 0.6, ref: 'pouso' },
      { em: 0.75, faz: 'salto', para: 'pouso', dur: 0.6 },
    ] });
  add('tecelagem', { nome: 'Tecelagem', dono: 'tecelao_carne', tipo: 'combo', seq: ['casulo_carne', 'descida_tecelao'], pausa: 0.3, alcance: [100, 420], recarga: 12, peso: 2 });
  DE.tecelao_carne = { gap: 1.6, fases: [F(1, ['casulo_carne', 'descida_tecelao']), F(0.5, ['casulo_carne', 'descida_tecelao', 'tecelagem'], { recargaMul: 0.8, aviso: 'O Tecelão estica a teia de carne pelo ninho inteiro.' })] };

  // O Alfa (fera de ossos)
  add('estouro_ossos', { nome: 'Estouro de Ossos', dono: 'colosso', anim: 'carga', q: [0.15, 0.8],
    prep: 0.9, exec: 0.95, rec: 0.9, vuln: 0.8, vulnParede: 2.2, alcance: [120, 900], recarga: 7, peso: 3, armadura: true, som: { prep: 'growl', exec: 'bite' },
    acoes: [{ em: 0.9, faz: 'investida', vel: 600, dur: 0.95, w: 240, h: 220, dano: 26, knock: 460, poeira: true, cor: '230,200,170' }] });
  add('garras_visceras', { nome: 'Garras Viscerais', dono: 'colosso', anim: 'garras', q: [0.35, 0.65],
    prep: 0.8, exec: 0.45, rec: 1.0, vuln: 1.3, alcance: [0, 330], recarga: 6, peso: 3, armadura: true, som: { prep: 'growl', exec: 'esp_terra' },
    acoes: [
      { em: 0.8, faz: 'golpe', w: 330, h: 250, ativo: 0.3, dano: 30, knock: 380, up: -280 },
      { em: 0.9, faz: 'area', alvos: 'linha', n: 3, passo: 120, inicio: 180, cascata: 0.12, aviso: 0.45, sprite: 'terra_estacas_grande', esc: 1.0, cor: '230,200,170', dano: 16, up: -360 },
    ] });
  add('furia_ossos', { nome: 'Fúria de Ossos', dono: 'colosso', tipo: 'combo', seq: ['garras_visceras', 'estouro_ossos'], pausa: 0.25, alcance: [0, 600], recarga: 12, peso: 2 });
  DE.colosso = { gap: 1.5, fases: [F(1, ['estouro_ossos', 'garras_visceras']), F(0.6, ['estouro_ossos', 'garras_visceras', 'rochedos_alfa'], { recargaMul: 0.85, aviso: 'O Alfa arranca ossos do próprio dorso.' }), F(0.3, ['estouro_ossos', 'garras_visceras', 'furia_ossos'], { recargaMul: 0.7, aviso: 'O Alfa não respira mais entre um golpe e outro.' })] };
  if (ESP.rochedos_alfa) Object.assign(ESP.rochedos_alfa, { anim: 'garras', q: [0.35, 0.7], copiavel: false, alcance: [90, 760] });

  // Guardião das Ruínas (lâminas e núcleo exposto)
  add('ferrao_peconha', { nome: 'Ferrão Peçonhento', dono: 'casca_roxa', anim: 'ferrao', q: [0.25, 0.5],
    prep: 0.7, exec: 0.3, rec: 0.9, vuln: 1.0, alcance: [120, 380], recarga: 5.5, peso: 3, som: { prep: 'growl', exec: 'bite' },
    acoes: [{ em: 0.7, faz: 'golpe', w: 380, h: 180, ativo: 0.22, dano: 18, knock: 300, veneno: 8 }] });
  add('pulso_nucleo', { nome: 'Pulso do Núcleo', dono: 'casca_roxa', anim: 'pulso', q: [0.25, 0.7],
    prep: 0.9, exec: 0.7, rec: 1.2, vuln: 1.8, alcance: [0, 700], recarga: 8, peso: 2, armadura: true, som: { prep: 'esp_carga', exec: 'esp_sombra' },
    acoes: [
      { em: 0.0, faz: 'area', alvos: 'volta', dist: 140, aviso: 0.9, ativo: 0.3, sprite: 'void_explosao', esc: 2.2, cor: '170,80,230', dano: 22, knock: 380, up: -380, tremor: 0.7 },
      { em: 1.0, faz: 'proj', angulos: [-0.35, 0, 0.35], sprite: 'void_cometa', esc: 1.1, vel: 420, alcance: 720, dano: 12, raio: 15, cor: '170,80,230' },
    ] });
  add('ceifa_cruz', { nome: 'Ceifa em Cruz', dono: 'casca_roxa', anim: 'cruz', q: [0.12, 0.35],
    prep: 0.5, exec: 0.4, rec: 0.9, vuln: 1.0, alcance: [0, 420], recarga: 7, peso: 2, som: { prep: 'esp_lamina', exec: 'esp_lamina' },
    acoes: [
      { em: 0.5, faz: 'golpe', w: 360, h: 300, ativo: 0.25, dano: 22, knock: 360 },
      { em: 0.6, faz: 'proj', sprite: 'sombra_estocada', esc: 1.6, vel: 560, alcance: 640, dano: 14, raio: 18, cor: '170,80,230', atravessa: true },
    ] });
  DE.casca_roxa = { gap: 1.5, fases: [F(1, ['ferrao_peconha', 'ceifa_cruz']), F(0.55, ['ferrao_peconha', 'ceifa_cruz', 'pulso_nucleo'], { recargaMul: 0.85, aviso: 'O núcleo do Guardião se abre no peito.' })] };

  // Fera Marcada (asas de lâmina)
  add('rasante_ceifador', { nome: 'Rasante Ceifador', dono: 'fera_marcada', anim: 'rasante', q: [0.2, 0.75],
    prep: 0.75, exec: 0.65, rec: 0.9, vuln: 1.0, vulnParede: 2.0, alcance: [220, 900], recarga: 6, peso: 3, armadura: true, som: { prep: 'growl', exec: 'bite' },
    acoes: [{ em: 0.75, faz: 'investida', vel: 760, dur: 0.6, w: 230, h: 220, dano: 26, knock: 440, rastro: 'sombra_rastro', cor: '220,90,80' }] });
  add('chuva_laminas', { nome: 'Chuva de Lâminas', dono: 'fera_marcada', anim: 'laminas', q: [0.35, 0.75],
    prep: 0.8, exec: 0.6, rec: 1.0, vuln: 1.2, alcance: [0, 760], recarga: 7, peso: 3, som: { prep: 'esp_carga', exec: 'esp_lamina' },
    acoes: [
      { em: 0.85, faz: 'proj', angulos: [-0.42, -0.2, 0, 0.2], sprite: 'punhal_sombra', esc: 1.5, vel: 540, alcance: 760, dano: 12, raio: 12, cor: '220,90,80' },
      { em: 1.05, faz: 'area', alvos: 'chuva', n: 3, passo: 150, cascata: 0.15, aviso: 0.7, sprite: 'pedra_espinho', esc: 1.2, cor: '220,90,80', dano: 14, up: -320 },
    ] });
  add('mergulho_fera', { nome: 'Mergulho', dono: 'fera_marcada', anim: 'walk', q: [0.7, 0.9],
    prep: 0.7, exec: 0.7, rec: 0.8, vuln: 1.4, alcance: [160, 700], recarga: 9, peso: 2, armadura: true, som: { prep: 'growl', exec: 'esp_terra' },
    acoes: [
      { em: 0.0, faz: 'area', alvos: 'zero', segue: 0.5, aviso: 1.2, ativo: 0.22, sprite: 'terra_rachadura', esc: 2.2, cor: '220,90,80', dano: 26, knock: 360, up: -380, tremor: 0.6, ref: 'pouso' },
      { em: 0.7, faz: 'salto', para: 'pouso', dur: 0.65 },
    ] });
  add('caca_aerea', { nome: 'Caçada Aérea', dono: 'fera_marcada', tipo: 'combo', seq: ['chuva_laminas', 'rasante_ceifador'], pausa: 0.25, alcance: [220, 760], recarga: 12, peso: 2 });
  DE.fera_marcada = { gap: 1.4, fases: [F(1, ['rasante_ceifador', 'chuva_laminas']), F(0.5, ['rasante_ceifador', 'chuva_laminas', 'mergulho_fera', 'caca_aerea'], { recargaMul: 0.8, aviso: 'A Fera Marcada abre as asas. A areia levanta.' })] };

  // A Raiz Necrótica (Torre, região 7)
  add('erupcao_necrotica', { nome: 'Erupção Necrótica', dono: 'raiz_necrotica', anim: 'erupcao', q: [0.3, 0.7],
    prep: 0.75, exec: 0.8, rec: 1.0, vuln: 1.4, alcance: [0, 760], recarga: 7, peso: 3, armadura: true, som: { prep: 'growl', exec: 'esp_terra' },
    acoes: [
      { em: 0.6, faz: 'area', alvos: 'linha', n: 6, passo: 100, inicio: 90, cascata: 0.11, aviso: 0.7, sprite: 'sombra_espinhos_grande', esc: 1.0, cor: '160,40,40', dano: 60, up: -380 },
      { em: 1.0, faz: 'zona', alvos: 'zero', dur: 4, tick: 0.6, lento: 0.5, sprite: 'sombra_tentaculos_massa', esc: 1.3, cor: '160,40,40', dano: 14 },
    ] });
  add('cerco_raizes', { nome: 'Cerco de Raízes', dono: 'raiz_necrotica', anim: 'erupcao', q: [0.3, 0.7],
    prep: 0.6, exec: 0.8, rec: 0.9, vuln: 1.0, alcance: [120, 760], recarga: 8, peso: 2, som: { prep: 'growl', exec: 'bite' },
    acoes: [{ em: 0.4, faz: 'area', alvos: 'chuva', n: 3, passo: 130, cascata: 0.18, aviso: 0.9, sprite: 'sombra_tentaculos', esc: 1.4, cor: '160,40,40', dano: 55, knock: 220, up: -420 }] });
  DE.raiz_necrotica = { gap: 1.3, fases: [F(1, ['erupcao_necrotica', 'cerco_raizes']), F(0.5, ['erupcao_necrotica', 'cerco_raizes'], { recargaMul: 0.7, aviso: 'Raízes negras rompem o chão da Torre.' })] };

  for (const k of ['leviata', 'tecelao_carne', 'colosso', 'casca_roxa', 'fera_marcada', 'raiz_necrotica']) if (E[k]) E[k].esp = DE[k];

  // lacaios por fase (MVP)
  if (V.MVP && V.MVP.lacaios) Object.assign(V.MVP.lacaios, {
    tecelao_carne: { kind: 'dama_aranha', n: 2, max: 3 },
    colosso: { kind: 'rastejador_osso', n: 2, max: 3 },
    casca_roxa: { kind: 'rastejador_osso', n: 1, max: 2 },
    fera_marcada: { kind: 'besta_voadora', n: 1, max: 2 },
  });

  // ---------------- Torre de Caça: variantes que herdam o corpo novo ----------------
  // (data/enemies.js copiou a espécie-base antes desta troca: o corpo, o desenho e os golpes vêm daqui;
  //  vida, dano e XP continuam os da faixa da região)
  const trocaBase = { tc1_chefe: 'fera_marcada', tc3_chefe: 'leviata', tc6_chefe: 'colosso', tc7_chefe: 'raiz_necrotica' };
  for (const id in trocaBase) {
    const v = E[id], b = E[trocaBase[id]]; if (!v || !b) continue;
    E[id] = Object.assign({}, v, { sprite: b.sprite, gig: b.gig, gigGolpe: b.gigGolpe, w: b.w, h: b.h, esp: b.esp, tcBase: trocaBase[id], gigante: true, noFlinch: true,
      attack: Object.assign({}, b.attack, { dmg: v.attack.dmg }), draw: b.draw });
    if (id === 'tc7_chefe') E[id].name = 'A Raiz Necrótica';
    if (V.SENTIDOS && V.SENTIDOS[trocaBase[id]]) V.SENTIDOS[id] = V.SENTIDOS[trocaBase[id]];
  }
  if (E.tc7_chefe && E.tc7_chefe.tom) E.tc7_chefe.tom = null;       // arte própria: sem o filtro de cor de variante

  // ---------------- recompensas ----------------
  // toda vitória: ouro, bálsamos e materiais (o núcleo e a brasa de chefe já vêm de src/equipamento.js);
  // arma temática rara (chance baixa, sobe com a Sorte pelo sistema de drop); a peça de chefe só na primeira.
  V.GIGANTES_RECOMPENSA = {
    leviata:        { ouro: 180, itens: [['balsamo', 2]], mats: { liga: 2 }, arma: ['presa_ressequida', 0.04] },
    tecelao_carne:  { ouro: 200, itens: [['balsamo', 2]], mats: { liga: 2 }, arma: ['adaga_da_aranha_negra', 0.04] },
    colosso:        { ouro: 220, itens: [['balsamo', 2]], mats: { liga: 2, brasa: 1 }, arma: ['machado_de_ossos_negros', 0.035] },
    casca_roxa:     { ouro: 260, itens: [['balsamo', 3]], mats: { liga: 3, brasa: 1 }, arma: ['wakizashi_das_runas_violetas', 0.03] },
    fera_marcada:   { ouro: 340, itens: [['balsamo', 3]], mats: { liga: 3, brasa: 2 }, arma: ['garra_alada_carmesim', 0.03] },
    tc7_chefe:      { ouro: 600, itens: [['balsamo', 4]], mats: { liga: 4, brasa: 3 }, arma: ['katana_da_sombra_viva', 0.03] },
  };
  if (V.EQUIP_CHEFES) V.EQUIP_CHEFES.tecelao_carne = V.EQUIP_CHEFES.tecelao_carne || 'eq_anel_olho';
  if (V.EQUIP_CHEFES && V.EQUIP_CHEFES.coletivo) delete V.EQUIP_CHEFES.coletivo;   // mini chefe: sem peça de chefe

  // horário de renascer (hora do jogo, 0–23) e a sala de cada um; null = não renasce (ou a Torre cuida)
  V.GIGANTES_RENASCE = {
    leviata: { hora: 3, sala: 'cisterna', id: 'coisa' },
    tecelao_carne: { hora: 0, sala: 'caverna_b', id: 'cb_t1' },
    colosso: { hora: 21, sala: 'caverna_c', id: 'alfa' },
    casca_roxa: { hora: 12, sala: 'ruinas_c', id: 'guardiao' },
    fera_marcada: { hora: 18, sala: 'prov_b', id: 'marcada' },
  };
})(window.V);
