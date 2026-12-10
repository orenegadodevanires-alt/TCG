window.V = window.V || {};
// Atualização de 10/12: cinco criaturas novas nas Rotas de Caça e um golpe especial próprio para cada
// monstro comum que tem folha de animação (o clipe 'special' em assets/bestiario_fluido, tocado por
// src/especiais.js). Chefes e subchefes ficam como estão: nenhum golpe novo para eles.
// Carrega depois de data/regioes_vizinhas.js (usa V.ROTAS_CACA e as salas dos andares).
(function (V) {
  'use strict';
  const E = V.ENEMIES, R = V.ROOMS, TI = V.FX_TINTA || {};

  // ================== 1. as cinco espécies ==================
  // [sprite, nome, nível, xp, vida, vel., vel. perseguição, dano, preparo, ativo, recuo, alcance, avanço, largura, altura, flutuação, atordoamento, classe]
  const T = [
    ['verme_duna', 'Verme das Dunas', 7, 95, 150, 55, 170, 17, 0.55, 0.25, 1.0, 86, 160, 70, 100, 0, 0.5, 'comum'],
    ['lobo_espinho', 'Lobo de Espinhos', 8, 70, 95, 95, 270, 13, 0.35, 0.2, 0.6, 64, 260, 62, 64, 0, 0.9, 'comum'],
    ['afogado', 'Afogado', 10, 90, 150, 55, 160, 18, 0.55, 0.25, 0.9, 74, 150, 52, 104, 0, 0.7, 'comum'],
    ['besouro_cristal', 'Besouro de Cristal', 12, 95, 170, 60, 190, 17, 0.45, 0.22, 0.85, 66, 200, 64, 60, 0, 0.45, 'comum'],
    ['golem_runa', 'Golem de Runa', 13, 170, 280, 45, 120, 26, 0.8, 0.3, 1.2, 96, 120, 80, 124, 0, 0.2, 'comum'],
  ];
  for (const [sp, name, lvl, xp, hp, spd, ch, dmg, wu, ac, rc, rg, lg, w, h, hv, sm, cls] of T) {
    E[sp] = {
      name, draw: 'carniceiro', sprite: sp, level: lvl, xp, hp, w, h, speed: spd, chaseSpeed: ch, sight: 400, hearing: 190, wakeRange: 330, loseTime: 4.5,
      attack: { range: rg, windup: wu, active: ac, recover: rc, dmg, lunge: lg, hitW: rg + 12, hitH: h, cooldown: 0.4 },
      flee: null, patrol: 120, stunMul: sm, hover: hv, classe: cls, drops: [], novo: true,
    };
  }
  E.verme_duna.noFlinch = false;
  if (V.SENTIDOS) Object.assign(V.SENTIDOS, {
    verme_duna: { via: ['vibracao', 'audicao'], vibra: 640, ouvido: 1.1, territorio: 1100, persiste: 5, passada: 120, estilo: 'emboscada' },     // sente os passos pela areia
    lobo_espinho: { via: ['olfato', 'audicao'], faro: 600, memoria: 40, ouvido: 1.2, territorio: 1500, persiste: 7, passada: 150, estilo: 'rastreador' },
    afogado: { via: ['audicao'], ouvido: 1.4, territorio: 900, persiste: 4, passada: 95, estilo: 'ouvinte' },
    besouro_cristal: { via: ['vibracao'], vibra: 520, territorio: 1000, persiste: 5, passada: 110, estilo: 'emboscada' },
    golem_runa: { via: ['audicao'], ouvido: 0.9, territorio: 1200, persiste: 9, passada: 90, estilo: 'ouvinte' },          // sentinela: não desiste
  });

  // ================== 2. materiais próprios ==================
  const MATS = {
    dente_verme: ['Dente de Verme', 'Dente em gancho do Verme das Dunas. Os caçadores do Junco fazem anzóis com ele.', 'chifre', 'incomum'],
    espinho_lobo: ['Espinho de Lobo', 'Espinho seco do dorso do Lobo de Espinhos. Quebra fácil, mas fura couro grosso.', 'chifre', 'incomum'],
    amuleto_afogado: ['Amuleto Afogado', 'Pingente de cobre verde preso ao pescoço dos Afogados. Ninguém reconhece o símbolo.', 'geleia', 'rara'],
    elitro_cristal: ['Élitro de Cristal', 'Asa dura do Besouro de Cristal. Brilha de leve no escuro, como as paredes da toca.', 'cristal', 'rara'],
    runa_viva: ['Pedra Rúnica Viva', 'Pedaço do Golem de Runa. A runa ainda acende quando alguém toca.', 'pedras', 'especial'],
  };
  V.MATS = V.MATS || {}; V.MAT_RARIDADE = V.MAT_RARIDADE || {};
  for (const id in MATS) {
    const [nome, desc, , rar] = MATS[id];
    V.ITEMS[id] = { name: nome, type: 'material', mat: true, valor: rar === 'incomum' ? 6 : rar === 'rara' ? 9 : 13, desc };
    V.MATS[id] = { name: nome, desc };
    V.MAT_RARIDADE[id] = rar;
    if (V.ROTAS_MATS && !V.ROTAS_MATS.includes(id)) V.ROTAS_MATS.push(id);
  }

  // ================== 3. nas Rotas de Caça ==================
  const CAT = { comum: [1, 1, 1], resistente: [1.6, 1.05, 1.3], especial: [1.2, 1.1, 1.5], elite: [2.4, 1.3, 3.2] };
  const ROTA = (V.ROTAS_CACA || {});
  // [espécie, lado, andar, nome na rota, categoria, posições]
  const NOVOS = [
    ['verme_duna', 'oeste', 1, 'Verme das Dunas Quebradas', 'especial', [41, 59, 99]],
    ['lobo_espinho', 'oeste', 2, 'Lobo do Espinheiro', 'comum', [41, 59, 92, 99]],
    ['afogado', 'oeste', 3, 'Afogado das Galerias', 'resistente', [41, 59, 99]],
    ['besouro_cristal', 'oeste', 4, 'Besouro da Toca de Cristal', 'resistente', [41, 59, 92, 99]],
    ['golem_runa', 'leste', 1, 'Golem de Runa do Leste', 'especial', [41, 59, 99]],
  ];
  V.NOVOS_MONSTROS = {};
  for (const [base, lado, andar, nome, cat, pos] of NOVOS) {
    const r = ROTA[lado], sid = (lado === 'oeste' ? 'rw' : 're') + '_a' + andar, S = R[sid], b = E[base];
    if (!r || !S || !b) continue;
    const a = r.andares[andar - 1], [mc, mr] = a.mats, nv = r.nivel0 + (andar - 1) * 2 + (cat === 'especial' ? 1 : 0), [mh, md, mx] = CAT[cat];
    const id = sid + '_m5';
    E[id] = Object.assign({}, b, { name: nome, level: nv, hp: Math.round(20 * nv * mh), xp: Math.round(14 * nv * mx),
      attack: Object.assign({}, b.attack, { dmg: Math.round((2.6 * nv + 2) * md) }), respawnH: 1,
      drops: [{ item: base === 'verme_duna' ? 'dente_verme' : base === 'lobo_espinho' ? 'espinho_lobo' : base === 'afogado' ? 'amuleto_afogado' : base === 'besouro_cristal' ? 'elitro_cristal' : 'runa_viva', chance: 0.3 }, { item: mc, chance: 0.4 }, { item: mr, chance: 0.08 }],
      chefe: false, titulo: null, unico: false, rota: true, rotaCat: cat, novo: true });
    if (V.SENTIDOS && V.SENTIDOS[base]) V.SENTIDOS[id] = V.SENTIDOS[base];
    pos.forEach((tx, k) => S.entities.push({ type: 'enemy', id: sid + '_n' + k, kind: id, tx, ty: 10 }));
    V.NOVOS_MONSTROS[base] = { variante: id, sala: sid, andar: a.nome, rota: r.titulo };
  }
  // a espécie-base também solta o material próprio (encontros fora da rota, Torre, testes)
  E.verme_duna.drops = [{ item: 'dente_verme', chance: 0.3 }, { item: 'casco_duna', chance: 0.3 }];
  E.lobo_espinho.drops = [{ item: 'espinho_lobo', chance: 0.3 }, { item: 'casca_espinho', chance: 0.3 }];
  E.afogado.drops = [{ item: 'amuleto_afogado', chance: 0.2 }, { item: 'escama_lodo', chance: 0.3 }];
  E.besouro_cristal.drops = [{ item: 'elitro_cristal', chance: 0.2 }, { item: 'cristal_toca', chance: 0.3 }];
  E.golem_runa.drops = [{ item: 'runa_viva', chance: 0.15 }, { item: 'lasca_selo', chance: 0.35 }];

  // ================== 4. missões de caça (começam ao pisar no andar) ==================
  const o = (id, tipo, texto, extra) => Object.assign({ id, tipo, texto }, extra || {});
  const MQ = (mid, base, titulo, desc, n, premio) => {
    const N = V.NOVOS_MONSTROS[base]; if (!N) return;
    V.MISSOES[mid] = { id: mid, titulo, obrig: false, entre: [1, 999], desc, auto: true, sala: N.sala,
      objetivos: [o('caca', 'matou', 'Derrotar ' + n + ' ' + E[N.variante].name.replace(/^(\S+)/, '$1s').replace('Vermes das', 'Vermes das'), { alvo: [N.variante, base], n })], recompensa: premio };
  };
  MQ('N97', 'verme_duna', 'O Que Anda Debaixo da Areia', 'A areia das Dunas Quebradas se mexe sozinha. Os caçadores do Junco pedem que alguém limpe o primeiro andar dos Vermes.', 4, [{ ouro: 90 }, { xp: 380 }]);
  MQ('N98', 'lobo_espinho', 'Matilha de Espinhos', 'Uma matilha nova desceu para a Floresta Seca. Os lobos têm espinhos no lugar do pelo.', 5, [{ ouro: 110 }, { xp: 460 }]);
  MQ('N99', 'afogado', 'Os Que Não Subiram', 'Corpos andam nas Galerias Alagadas. Eles não respiram, mas também não param.', 4, [{ ouro: 140 }, { xp: 560 }]);
  MQ('N100', 'besouro_cristal', 'Asas de Vidro', 'Besouros de cristal comem as paredes das Cavernas. Se continuarem, o teto cai.', 5, [{ ouro: 170 }, { xp: 660 }]);
  MQ('N101', 'golem_runa', 'A Sentinela que Acordou', 'Nas Ruínas do Leste, uma pedra com runa se levantou e não deixa ninguém passar.', 3, [{ ouro: 220 }, { xp: 820 }]);

  // ================== 5. lendas do Bestiário ==================
  const L = V.BESTIARIO_LENDAS = V.BESTIARIO_LENDAS || {};
  const lenda = (k, de, t) => { L[k] = { de, t }; const N = V.NOVOS_MONSTROS[k]; if (N) L[N.variante] = L[k]; };
  lenda('verme_duna', 'Lenda local — Vila do Junco', 'Os caçadores do Junco não pisam duas vezes no mesmo lugar das Dunas Quebradas. O Verme ouve o passo pela areia e sobe por baixo, de boca aberta. Quem sobrevive conta que o chão ficou quente um instante antes.');
  lenda('lobo_espinho', 'Caderno do Caçador', 'Parente dos lobos de ossos, mas a Floresta Seca mudou o couro deles: onde havia pelo, nasceu espinho. Quando se arrepia, o lobo atira os espinhos. Anote: ele sempre ataca o mais lento do grupo.');
  lenda('afogado', 'Lenda local — Vila do Junco', 'Na vila se diz que as Galerias guardam quem caiu no canal e ninguém procurou. O Afogado anda devagar e vomita o lodo que engoliu. Todos carregam o mesmo amuleto de cobre verde, e ninguém sabe de quem é o símbolo.');
  lenda('besouro_cristal', 'Caderno do Caçador', 'Come o cristal das paredes da toca e fica com a carapaça igual. Quando bate as patas no chão, o cristal de baixo responde e brota em lança. Golpe de lâmina escorrega no casco: prefira o que esmaga.');
  lenda('golem_runa', 'Dossiês da Guarda', 'Os Dossiês falam de sentinelas de pedra deixadas pelos clãs antigos para guardar as ruínas do Leste. A runa no peito ainda manda: proteger. Só que ninguém lembra mais o quê. Ele arranca pedra rúnica do chão e arremessa.');

  // ================== 6. os golpes especiais ==================
  const FIO = 'saturate(0) brightness(2.2)', CARNE = 'hue-rotate(-70deg) saturate(1.5) brightness(0.95)', AREIA = 'sepia(1) saturate(1.6) hue-rotate(-12deg)',
    OSSO = 'sepia(1) saturate(0.5) brightness(1.25)', VENENO = 'hue-rotate(-150deg) saturate(1.5) brightness(1.1)', CRISTAL = 'hue-rotate(55deg) saturate(1.6)', MOFO = 'hue-rotate(-150deg) saturate(1.2) brightness(1.4)';
  const grr = { prep: 'growl', exec: 'bite' };
  const N = {
    tremor_dunas: { nome: 'Tremor das Dunas', dono: 'verme_duna', prep: 0.7, exec: 0.45, rec: 0.9, alcance: [0, 420], recarga: 8, som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [{ em: 0.0, faz: 'area', alvos: 'zero', segue: 0.45, aviso: 0.8, sprite: 'terra_estacas_grande', esc: 0.85, cor: '220,180,110', dano: 16, knock: 200, up: -440, tremor: 0.45, som: 'esp_terra' }] },
    rajada_espinhos: { nome: 'Rajada de Espinhos', dono: 'lobo_espinho', prep: 0.5, exec: 0.3, rec: 0.6, alcance: [120, 480], recarga: 7, som: grr,
      acoes: [{ em: 0.5, faz: 'proj', angulos: [-0.13, 0, 0.13], sprite: 'sombra_dardo', filtro: AREIA, esc: 0.9, vel: 560, alcance: 520, dano: 7, raio: 9, cor: '160,120,70', impacto: 'void_faisca_b', som: 'swing' }] },
    vomito_lodo: { nome: 'Vômito do Lodo', dono: 'afogado', prep: 0.65, exec: 0.3, rec: 0.75, alcance: [100, 440], recarga: 7, som: grr,
      acoes: [{ em: 0.65, faz: 'proj', arco: 0.75, sprite: 'fogo_bola', quadro: 1, filtro: TI.verde_acido, esc: 0.8, alcance: 700, dano: 8, raio: 12, cor: '140,200,90', marca: true, veneno: 3,
        poca: { dur: 3, tick: 0.7, dano: 4, sprite: 'fogo_chao', filtro: TI.verde_acido, esc: 0.95, forma: { w: 70, h: 26 }, veneno: 3 } }] },
    estilhacos_cristal: { nome: 'Estilhaços de Cristal', dono: 'besouro_cristal', prep: 0.55, exec: 0.8, rec: 0.7, alcance: [60, 380], recarga: 7, som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [{ em: 0.1, faz: 'area', alvos: 'linha', n: 4, passo: 70, inicio: 70, cascata: 0.12, aviso: 0.45, sprite: 'gelo_estacas', filtro: CRISTAL, esc: 0.9, cor: '190,120,255', dano: 12, up: -320, som: 'esp_terra' }] },
    pedra_runica: { nome: 'Pedra Rúnica', dono: 'golem_runa', prep: 0.85, exec: 0.3, rec: 1.0, alcance: [140, 560], recarga: 8, som: { prep: 'esp_carga', exec: 'swing' },
      carga: { sprite: 'icones_runas', quadro: 3, onde: 'mao', esc: 1.1, filtro: TI.verde },
      acoes: [{ em: 0.85, faz: 'proj', arco: 0.9, sprite: 'fogo_rocha', esc: 1.0, alcance: 900, dano: 12, raio: 16, cor: '120,220,140', marca: true,
        explode: { sprite: 'explosao_terra', esc: 1.15, dano: 12, knock: 260, up: -300, ativo: 0.2, som: 'esp_terra' } }] },
    tentaculos_chao: { nome: 'Tentáculos do Chão', dono: 'gestante', prep: 0.7, exec: 0.8, rec: 0.8, alcance: [60, 460], recarga: 8, som: grr,
      acoes: [{ em: 0.0, faz: 'area', alvos: 'zero', segue: 0.4, aviso: 0.85, ativo: 0.25, sprite: 'sombra_tentaculos', filtro: CARNE, esc: 1.1, cor: '170,50,60', dano: 14, knock: 200, up: -400 }] },
    grito_lamentoso: { nome: 'Grito Lamentoso', dono: 'chorador', prep: 0.6, exec: 0.35, rec: 0.7, alcance: [80, 420], recarga: 8, som: { prep: 'growl', exec: 'esp_vento' },
      acoes: [{ em: 0.6, faz: 'proj', sprite: 'gelo_sopro', filtro: FIO, esc: 1.0, vel: 420, alcance: 460, dano: 6, raio: 22, knock: 380, up: -160, atordoa: true, cor: '230,230,240' }] },
    teia_tecela: { nome: 'Teia', dono: 'tecela', prep: 0.6, exec: 0.4, rec: 0.7, alcance: [80, 440], recarga: 9, som: { prep: 'growl', exec: 'esp_vento' },
      acoes: [{ em: 0.3, faz: 'zona', alvos: 'zero', segue: 0.3, aviso: 0.5, dur: 3.5, tick: 0.8, dano: 3, lento: 0.65, sprite: 'nuvem_negra', filtro: 'invert(1) saturate(0) brightness(1.1)', esc: 0.9, forma: { w: 150, h: 46 }, cor: '235,235,240' }] },
    furia_duas_cabecas: { nome: 'Fúria das Duas Cabeças', dono: 'carniceiro', prep: 0.5, exec: 0.7, rec: 0.85, alcance: [0, 200], recarga: 8, som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'frente', dist: 70, aviso: 0.5, ativo: 0.15, sprite: 'terra_rachadura', esc: 1.1, cor: '200,150,110', dano: 11, knock: 160, tremor: 0.2 },
        { em: 0.45, faz: 'area', alvos: 'frente', dist: 85, aviso: 0.5, ativo: 0.18, sprite: 'terra_rachadura', esc: 1.45, cor: '200,150,110', dano: 15, knock: 280, up: -260, tremor: 0.4, som: 'esp_terra' },
      ] },
    salto_descarnado: { nome: 'Salto Descarnado', dono: 'descarnado', prep: 0.45, exec: 0.7, rec: 0.75, alcance: [140, 420], recarga: 8, som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'zero', segue: 0.35, aviso: 0.95, ativo: 0.2, sprite: 'terra_rachadura', esc: 1.3, cor: '200,120,100', dano: 15, knock: 260, up: -300, tremor: 0.35, ref: 'pouso' },
        { em: 0.4, faz: 'salto', para: 'pouso', dur: 0.55 },
      ] },
    ferrao_venenoso: { nome: 'Ferrão Venenoso', dono: 'aranha_ossos', prep: 0.55, exec: 0.3, rec: 0.6, alcance: [100, 460], recarga: 7, som: grr,
      acoes: [{ em: 0.55, faz: 'proj', sprite: 'sombra_dardo', filtro: VENENO, esc: 1.1, vel: 520, alcance: 520, dano: 7, raio: 10, veneno: 4, cor: '120,220,90', impacto: 'void_faisca_b', som: 'swing' }] },
    patas_de_lanca: { nome: 'Patas de Lança', dono: 'dama_aranha', prep: 0.55, exec: 0.25, rec: 0.7, alcance: [0, 170], recarga: 6.5, som: { prep: 'growl', exec: 'esp_lamina' },
      acoes: [{ em: 0.55, faz: 'golpe', w: 130, h: 70, ativo: 0.18, dano: 14, knock: 260, sprite: 'sombra_lanca', filtro: OSSO, esc: 1.3, origem: true, cor: '200,180,150' }] },
    chuva_de_garras: { nome: 'Chuva de Garras', dono: 'aranha_braco', prep: 0.55, exec: 1.0, rec: 0.65, alcance: [60, 520], recarga: 8, som: { prep: 'growl', exec: 'esp_lamina' },
      acoes: [{ em: 0.2, faz: 'area', alvos: 'chuva', n: 3, passo: 90, cascata: 0.14, aviso: 0.75, ativo: 0.14, sprite: 'punhal_sombra_diag', filtro: TI.vinho, cai: true, forma: { w: 34, h: 90 }, cor: '200,40,60', dano: 11, knock: 160 }] },
    chicote_cauda: { nome: 'Chicote de Cauda', dono: 'rastejador_osso', prep: 0.6, exec: 0.3, rec: 0.8, alcance: [0, 210], recarga: 7, som: grr,
      acoes: [{ em: 0.6, faz: 'golpe', w: 200, h: 50, baixo: true, ativo: 0.2, dano: 12, knock: 260, sprite: 'sombra_tentaculo_chicote', filtro: OSSO, esc: 2.1, origem: true, cor: '210,190,150' }] },
    bote_rastejante: { nome: 'Bote Rastejante', dono: 'rastejador', prep: 0.45, exec: 0.32, rec: 0.7, alcance: [120, 380], recarga: 6.5, som: grr,
      acoes: [{ em: 0.45, faz: 'investida', vel: 620, dur: 0.32, w: 70, h: 64, dano: 11, knock: 220, poeira: true }] },
    fios_de_carne: { nome: 'Fios de Carne', dono: 'tecelao_gore', prep: 0.7, exec: 0.8, rec: 0.8, alcance: [60, 480], recarga: 8, som: grr,
      acoes: [{ em: 0.0, faz: 'area', alvos: 'zero', segue: 0.4, aviso: 0.9, ativo: 0.25, sprite: 'sombra_tentaculos', filtro: TI.vinho, esc: 1.2, cor: '200,40,60', dano: 15, knock: 200, up: -380 }] },
    bola_de_espinhos: { nome: 'Bola de Espinhos', dono: 'fera_deserto', prep: 0.6, exec: 0.45, rec: 0.8, alcance: [140, 460], recarga: 7, som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [{ em: 0.6, faz: 'investida', vel: 600, dur: 0.45, w: 84, h: 70, dano: 13, knock: 300, poeira: true, rastro: 'terra_vaga', esc: 0.6, baixo: true }] },
    enxame_ferroes: { nome: 'Enxame de Ferrões', dono: 'inseto_deserto', prep: 0.5, exec: 0.3, rec: 0.6, alcance: [100, 440], recarga: 7, som: { prep: 'growl', exec: 'swing' },
      acoes: [{ em: 0.5, faz: 'proj', angulos: [0.08, 0.22, 0.36], sprite: 'sombra_dardo', filtro: AREIA, esc: 0.75, vel: 520, alcance: 480, dano: 5, raio: 8, veneno: 2, cor: '230,190,80' }] },
    sopro_de_fogo: { nome: 'Sopro de Fogo', dono: 'besta_voadora', prep: 0.6, exec: 0.7, rec: 0.8, alcance: [60, 400], recarga: 8, som: { prep: 'esp_carga', exec: 'esp_fogo' },
      carga: { sprite: 'fogo_orbe_carga', onde: 'mao', esc: 0.9 },
      acoes: [{ em: 0.15, faz: 'area', alvos: 'linha', n: 3, passo: 72, inicio: 70, cascata: 0.1, aviso: 0.45, sprite: 'fogo_chao', esc: 1.1, cor: '255,140,50', dano: 11, knock: 180, som: 'esp_fogo' }] },
    bolha_corrosiva: { nome: 'Bolha Corrosiva', dono: 'demonio_umido', prep: 0.6, exec: 0.3, rec: 0.75, alcance: [120, 500], recarga: 7.5, som: { prep: 'growl', exec: 'swing' },
      acoes: [{ em: 0.6, faz: 'proj', arco: 0.8, sprite: 'fogo_bola', quadro: 2, filtro: TI.verde_acido, esc: 0.9, alcance: 800, dano: 9, raio: 12, cor: '140,220,90', marca: true, veneno: 3,
        explode: { sprite: 'explosao_fogo', filtro: TI.verde_acido, esc: 0.85, dano: 8, knock: 200, ativo: 0.2, veneno: 3 } }] },
    nuvem_de_moscas: { nome: 'Nuvem de Moscas', dono: 'inseto_umido', prep: 0.55, exec: 0.4, rec: 0.6, alcance: [60, 420], recarga: 9, som: { prep: 'growl', exec: 'esp_vento' },
      acoes: [{ em: 0.3, faz: 'zona', alvos: 'zero', segue: 0.5, aviso: 0.5, dur: 3.2, tick: 0.7, dano: 3, veneno: 2, sprite: 'nuvem_negra', filtro: 'hue-rotate(60deg) saturate(0.6) brightness(0.9)', esc: 0.9, forma: { w: 140, h: 80 }, cor: '120,130,60' }] },
    esporos: { nome: 'Esporos', dono: 'aracnideo_fungo', prep: 0.6, exec: 0.4, rec: 0.7, alcance: [0, 220], recarga: 9, som: { prep: 'growl', exec: 'esp_vento' },
      acoes: [{ em: 0.55, faz: 'zona', dist: 1, aviso: 0.15, dur: 3, tick: 0.7, dano: 4, veneno: 3, sprite: 'nuvem_negra', filtro: MOFO, esc: 1.1, forma: { w: 220, h: 90 }, cor: '120,220,90' }] },
    guincho: { nome: 'Guincho', dono: 'morcego_fungo', prep: 0.5, exec: 0.3, rec: 0.6, alcance: [80, 420], recarga: 7.5, som: { prep: 'growl', exec: 'esp_vento' },
      acoes: [{ em: 0.5, faz: 'proj', angulos: [0.22], sprite: 'gelo_sopro', filtro: 'hue-rotate(60deg) saturate(1.6)', esc: 0.85, vel: 440, alcance: 440, dano: 5, raio: 22, knock: 300, atordoa: true, cor: '190,120,255' }] },
    furia_mutante: { nome: 'Fúria Mutante', dono: 'mutante_lab', prep: 0.7, exec: 0.5, rec: 0.9, alcance: [0, 380], recarga: 8, som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'frente', dist: 75, aviso: 0.7, ativo: 0.2, sprite: 'terra_rachadura', esc: 1.5, cor: '170,200,90', dano: 15, knock: 300, up: -280, tremor: 0.4, som: 'esp_terra' },
        { em: 0.75, faz: 'onda', sprite: 'terra_onda', esc: 0.75, vel: 320, alcance: 340, dano: 8, cor: '170,200,90' },
      ] },
  };
  for (const id in N) V.ESPECIAIS[id] = Object.assign({ copiavel: true, janela: [0, (N[id].prep || 0.5) + 0.1], custo: 18, peso: 1 }, N[id]);
  // monstro comum sai mais rápido do golpe do que um chefe: janela de vulnerabilidade curta e sem armadura
  for (const id in N) V.ESPECIAIS[id].vuln = 0.6;

  // sprite -> [golpe, espécie de referência para o dano]
  const DO_SPRITE = {
    verme_duna: ['tremor_dunas', 'verme_duna'], lobo_espinho: ['rajada_espinhos', 'lobo_espinho'], afogado: ['vomito_lodo', 'afogado'],
    besouro_cristal: ['estilhacos_cristal', 'besouro_cristal'], golem_runa: ['pedra_runica', 'golem_runa'], abominacao: ['tentaculos_chao', 'gestante'],
    demonio: ['grito_lamentoso', 'chorador'], mulher: ['teia_tecela', 'tecela'], duas_cabecas: ['furia_duas_cabecas', 'carniceiro'],
    esqueleto_carne: ['salto_descarnado', 'descarnado'], aranha: ['ferrao_venenoso', 'aranha_ossos'], dama_aranha: ['patas_de_lanca', 'dama_aranha'],
    aranha_braco: ['chuva_de_garras', 'aranha_braco'], rastejador_osso: ['chicote_cauda', 'rastejador_osso'], rastejador: ['bote_rastejante', 'rastejador'],
    tecelao_gore: ['fios_de_carne', 'tecelao_gore'], fera_deserto: ['bola_de_espinhos', 'fera_deserto'], inseto_deserto: ['enxame_ferroes', 'inseto_deserto'],
    besta_voadora: ['sopro_de_fogo', 'besta_voadora'], demonio_umido: ['bolha_corrosiva', 'demonio_umido'], inseto_umido: ['nuvem_de_moscas', 'inseto_umido'],
    aracnideo_fungo: ['esporos', 'aracnideo_fungo'], morcego_fungo: ['guincho', 'morcego_fungo'], mutante_lab: ['furia_mutante', 'mutante_lab'],
  };
  V.ESPECIAIS_SPRITE = DO_SPRITE;
  // chefe, subchefe, mini chefe, gigante e duelista: ficam como estão
  const ehChefe = (d) => !!(d.chefe || d.gigante || d.mini || d.boss || d.unico || d.titulo || d.actor || d.duelo || d.classe === 'subchefe' || d.tcCat === 'chefe' || d.rotaCat === 'chefe');
  V.ligaEspeciaisComuns = function () {
    let n = 0;
    for (const k in E) {
      const d = E[k], m = d && DO_SPRITE[d.sprite]; if (!m || d.esp || ehChefe(d)) continue;
      const ref = E[m[1]], esp = V.ESPECIAIS[m[0]]; if (!esp) continue;
      d.esp = { gap: 2.6, fases: [{ vida: 1, esp: [m[0]] }] };
      d.espNome = esp.nome;
      d.espDano = ref && ref.attack && d.attack ? Math.max(1, Math.min(6, d.attack.dmg / ref.attack.dmg)) : 1;
      n++;
    }
    return n;
  };
  // ================== 7. vida na tela: partículas dos golpes e das criaturas ==================
  // ambiente de cada criatura nova (e de algumas antigas que pediam): [tipo de partícula, cor, por segundo, altura 0..1]
  const AMB = {
    verme_duna: ['dust', '196,160,104', 5, 0], golem_runa: ['spark', '120,230,150', 3, 0.55], besouro_cristal: ['spark', '200,140,255', 2.5, 0.4],
    afogado: ['drip', '110,150,90', 2, 0.6], lobo_espinho: ['dust', '120,100,70', 2, 0],
    inseto_umido: ['mote', '150,160,80', 3, 0.5], aracnideo_fungo: ['mote', '140,220,100', 2.5, 0.5], morcego_fungo: ['mote', '190,140,230', 1.5, 0.5],
    demonio_umido: ['drip', '120,190,80', 1.5, 0.6], besta_voadora: ['spark', '255,150,60', 1, 0.5],
  };
  V.AMBIENTE_MONSTROS = AMB;
  const corDe = (d) => { for (const a of d.acoes || []) { if (a.cor) return a.cor; if (a.explode && a.explode.cor) return a.explode.cor; } return '255,200,140'; };
  function vida(G, dt) {
    const fx = V.fx, cam = G.cam; if (!fx || !cam || !G.ents) return;
    for (const e of G.ents) {
      if (e.type !== 'enemy' || e.dead || e.oculto || !e.def) continue;
      const cx = e.cx(), py = e.feetY(); if (cx < cam.x - 80 || cx > cam.x + V.W + 80) continue;
      const a = AMB[e.def.sprite];
      if (a && Math.random() < dt * a[2] * (e.state === 'chase' ? 1.6 : 1)) fx.emit(a[0], cx + (Math.random() - 0.5) * e.w, py - e.h * a[3], { c: a[1], spread: 6 });
      // golpe especial de monstro comum: brilho subindo no preparo e estouro de faíscas no instante do golpe
      const i = e.espInst; if (!i || i.fim || !i.def || !N[i.id]) continue;
      const d = i.def, c = corDe(d), prep = d.prep || 0.5;
      if (i.t < prep && Math.random() < dt * 22) fx.emit('spark', cx + (Math.random() - 0.5) * e.w * 1.1, py - Math.random() * e.h * 0.9, { c });
      if (i.t >= prep && !i._estouro) { i._estouro = true; fx.emit('hit', cx + e.face * e.w * 0.45, py - e.h * 0.5, { n: 12, c, dir: e.face }); if (fx.impact) fx.impact(G, 0.25); }
    }
  }

  // depois que todos os dados carregaram (os gigantes e a Torre montam cópias depois deste arquivo)
  document.addEventListener('DOMContentLoaded', () => {
    V.ligaEspeciaisComuns();
    if (V.fx && V.fx.update && !V.fx.update._vida) { const up = V.fx.update; V.fx.update = function (dt, G) { const r = up.apply(this, arguments); try { if (G && G.scene === 'play') vida(G, dt); } catch (err) { /* efeito é enfeite: nunca derruba o jogo */ } return r; }; V.fx.update._vida = true; }
    const II = V.iconesItens; if (II && II.ARQ) for (const id in MATS) II.ARQ[id] = MATS[id][2];
  });
})(window.V);
