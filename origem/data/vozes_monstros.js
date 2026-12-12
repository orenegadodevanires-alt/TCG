window.V = window.V || {};
// Vozes dos monstros (12/12/2026). Antes, todo monstro chamava 'growl' sem dizer quem era e caía no grupo
// do lobo (com uivo): demônio, aranha e soldado uivavam e rosnavam como lobo. Agora cada espécie tem o seu
// kit de rosnado (alerta), ataque, dor e morte, e um tom próprio (velocidade do arquivo), para o jogador
// reconhecer o monstro pelo som. Variantes da mesma espécie (Torre de Caça, rotas) usam o kit da espécie
// com o tom um pouco deslocado; elites e chefes mais graves.
// Arquivos novos em assets/audio/vozes (Pixabay, Pixabay Content License; registro abaixo). Volume
// igualado pela energia medida de cada arquivo (tools/vozes_monstros_escolha.txt).
(function (V) {
  'use strict';
  const S = V.SONS; if (!S) return;

  // [arquivo, energia (rms) medida, página no Pixabay]
  const ARQ = [
    ['choro_lamento_1', 0.146, 'horror-ghostly-wail-511318'], ['choro_lamento_2', 0.225, 'film-special-effects-glass-wail-570451'],
    ['choro_grito_1', 0.163, 'film-special-effects-zombie-screech-sound-effect-312865'], ['choro_grito_2', 0.150, 'horror-banshee-screaming-sound-effect-312864'],
    ['choro_gemido', 0.176, 'film-special-effects-creepy-ghost-moan-sfx-482864'], ['choro_morte', 0.168, 'horror-ghostly-wail-2-511321'],
    ['demonio_rosnado_1', 0.202, 'horror-monster-growl-382706'], ['demonio_rosnado_2', 0.146, 'horror-monster-growl-376892'],
    ['demonio_morte', 0.100, 'film-special-effects-monster-demon-voice-death-defeat-scream-582531'], ['umido_rosnado_curto', 0.221, 'horror-monster-growl-390285'],
    ['aranha_passos', 0.052, 'nature-giant-spider-walking-511319'], ['aranha_chiado', 0.073, 'horror-beast-hiss-436212'],
    ['aranha_estalos', 0.080, 'nature-dolphin-clicking-487655'],
    ['gosma_1', 0.084, 'film-special-effects-slime-squish-7-218571'], ['gosma_2', 0.078, 'film-special-effects-slime-squish-2-218566'],
    ['gosma_3', 0.075, 'film-special-effects-slime-squish-12-219047'], ['gosma_curta', 0.074, 'film-special-effects-slime-squish-5-218569'],
    ['dama_rosnado_1', 0.141, 'horror-dark-witch-growl-sound-effect-angry-female-snarl-553606'], ['dama_rosnado_2', 0.240, 'people-dark-witch-annoyed-growl-sinister-female-voice-sfx-553605'],
    ['dama_chiado', 0.118, 'horror-dark-witch-annoyed-hiss-supernatural-female-sfx-553603'], ['dama_grito', 0.324, 'film-special-effects-scary-scream-401725'],
    ['dama_gemido', 0.195, 'horror-creepy-ghosts-moan-sfx-482866'], ['dama_morte_1', 0.181, 'people-female-groaning-creepy-102187'],
    ['dama_morte_2', 0.117, 'horror-monster-zombie-scream-105972'],
    ['morto_gemido', 0.318, 'horror-zombie-groan-sfx-450451'], ['ossos_estalando', 0.105, 'film-special-effects-bones-cracking-482875'],
    ['osso_quebra', 0.106, 'film-special-effects-bone-crack-3-121580'], ['morto_mordida', 0.081, 'film-special-effects-zombie-bite-96528'],
    ['rastejador_rosnado', 0.215, 'horror-angry-creature-38085'], ['queda_corpo', 0.106, 'film-special-effects-dramatic-death-collapse-352720'],
    ['ceifador_tagarela', 0.179, 'film-special-effects-gibbering-mouther-shriek-98620'], ['ceifador_rugido', 0.053, 'film-special-effects-small-monster-roar-144759'],
    ['ceifador_guincho', 0.173, 'horror-monster-shriek-100292'], ['ceifador_bip', 0.060, 'film-special-effects-monster-screech-368677'],
    ['mosca_1', 0.026, 'nature-fly-insect-381879'], ['mosca_2', 0.026, 'nature-buzzing-fly-381878'], ['asas_vespa', 0.067, 'film-special-effects-wasp-wings-2-101131'],
    ['morcego_guincho', 0.049, 'film-special-effects-double-squeak-2-103875'], ['morcego_grito_1', 0.441, 'film-special-effects-screech-103071'],
    ['morcego_grito_2', 0.529, 'film-special-effects-screech-103213'],
    ['alado_grito', 0.349, 'nature-hawk-call-sound-effect-hawk-cry-364472'], ['alado_guincho', 0.120, 'horror-demonic-screech-01-502919'],
    ['alado_morte', 0.143, 'horror-demonic-woman-scream-6333'],
    ['pedra_arrasta', 0.154, 'film-special-effects-stoneblockdragwoodgrind-82327'], ['pedra_desaba', 0.268, 'film-special-effects-rock-cinematic-161648'],
    ['construto_rugido', 0.185, 'film-special-effects-robotic-monster-roar-96249'], ['rugido_profundo', 0.115, 'film-special-effects-super-deep-growl-86749'],
    ['afogado_rosnado', 0.082, 'horror-monster-growl-6311'], ['afogado_gorgolejo', 0.064, 'film-special-effects-drowning-girl-3-83786'],
    ['carniceiro_rosnado_1', 0.124, 'horror-scary-monster-growl-roar-7-199383'], ['carniceiro_rosnado_2', 0.125, 'horror-colossal-growl-48221'],
    ['carniceiro_ataque_1', 0.166, 'horror-scary-monster-growl-roar-2-199380'], ['carniceiro_ataque_2', 0.191, 'horror-scary-monster-growl-roar-3-199376'],
    ['carniceiro_morte', 0.310, 'horror-deep-sea-growl-401721'],
    ['gigante_rosnado', 0.295, 'horror-dinosaur-growl-487679'], ['gigante_rugido', 0.314, 'film-special-effects-epic-dragon-roar-364481'],
    ['fera_rosnado_1', 0.247, 'horror-beast-growl-494304'], ['fera_rosnado_2', 0.077, 'nature-bear-growl-191995'],
    ['fera_rugido_1', 0.308, 'nature-powerful-lion-roar-sound-effect-high-quality-sfx-444190'], ['fera_rugido_2', 0.154, 'film-special-effects-large-monster-roar-195717'],
    ['fera_morte', 0.113, 'nature-lion-roar-sound-effect-324751'],
    ['verme_tremor', 0.070, 'nature-earthquake-rumble-amp-cracking-379298'], ['verme_rastejo', 0.100, 'film-special-effects-worm-crawl-277574'],
    ['besouro_estalo', 0.039, 'film-special-effects-clicking-433009'], ['cristal_sino', 0.017, 'film-special-effects-clear-bell-chime-487898'],
    ['humano_esforco_1', 0.049, 'people-male-exertion-grunts-02-352731'], ['humano_esforco_2', 0.084, 'people-male-exertion-grunts-352689'],
    ['humano_grunhido', 0.136, 'people-weird-grunt-85631'], ['humano_alerta', 0.041, 'people-disapproving-male-grunt-38196'],
    ['humano_dor_1', 0.061, 'people-male-groan-of-pain-357971'], ['humano_dor_2', 0.180, 'people-man-pain-scream-567203'],
    ['humano_morte_1', 0.243, 'people-male-death-scream-123078'], ['humano_morte_2', 0.088, 'people-male-death-scream-horror-352706'],
  ];
  // rugido sem monstro definido (fenda que empurra, Frenesi de Zero): grupo grande, nunca o do lobo (antes caía
  // no primeiro grupo da lista, o 'lobo', com uivo)
  if (S.eventos && S.eventos.growl && S.eventos.growl.por_familia) S.eventos.growl.por_familia.outros = 'grunhido_grande';
  S.vozes = S.vozes || {};
  for (const [n, rms] of ARQ) S.vozes[n] = { file: 'assets/audio/vozes/' + n + '.mp3', vol: Math.min(1, Math.max(0.35, 0.14 / rms)) };
  V.SONS_LICENCAS = (V.SONS_LICENCAS || []).concat(ARQ.map(([n, , slug]) => ({
    arq: 'vozes/' + n + '.mp3', titulo: slug.replace(/^(horror|nature|people|film-special-effects)-/, '').replace(/-\d+$/, ''),
    id: +slug.split('-').pop(), url: 'https://pixabay.com/sound-effects/' + slug + '/', fonte: 'Pixabay',
    licenca: 'Pixabay Content License (https://pixabay.com/service/license-summary/)', comercial: true, atribuicao: false,
    restricao: 'não revender/redistribuir o arquivo isolado', baixado: '2026-12-12' })));

  // Kits: rosnado (ao ver Zero / preparar golpe), ataque (no golpe), dor (ao apanhar), morte.
  // 'v:' vozes/, 'm:' monstros/, 's:' sfx/; '|n' corta em n segundos. duplo: toca o rosnado de novo mais grave
  // (as duas cabeças do Carniceiro). camada: som extra no golpe/morte (osso, pedra, vidro).
  V.VOZES = {
    lobo:      { rosnado: ['m:lobo_ataque_1', 'm:lobo_ataque_3|1.8', 'm:lobo_ataque_6'], ataque: ['m:lobo_ataque_2|1.4', 'm:lobo_ataque_5|1.2', 'm:lobo_ataque_6'],
                 dor: ['m:lobo_ataque_6|0.6'], morte: ['m:lobo_uivo|2.6'] },
    choro:     { rosnado: ['v:choro_lamento_1|2.4', 'v:choro_lamento_2'], ataque: ['v:choro_grito_1|1.5', 'v:choro_grito_2|1.6'],
                 dor: ['v:choro_gemido|1.2'], morte: ['v:choro_morte|3'] },
    demonio:   { rosnado: ['v:demonio_rosnado_1|2.2', 'v:demonio_rosnado_2|2.2', 'm:grunhido_17|2.4'], ataque: ['m:grunhido_19|1.6', 'v:umido_rosnado_curto'],
                 dor: ['v:umido_rosnado_curto|0.7'], morte: ['v:demonio_morte'] },
    aranha:    { rosnado: ['v:aranha_estalos|1.4', 'v:aranha_chiado|1.6', 'v:aranha_passos|1.5'], ataque: ['v:aranha_chiado|1.0', 'v:aranha_estalos|0.8'],
                 dor: ['v:aranha_estalos|0.5'], morte: ['v:gosma_1', 'v:gosma_2'] },
    dama:      { rosnado: ['v:dama_rosnado_1', 'v:dama_rosnado_2'], ataque: ['v:dama_chiado', 'v:dama_grito|1.4'],
                 dor: ['v:dama_gemido|1.2'], morte: ['v:dama_morte_1|3', 'v:dama_morte_2'] },
    morto:     { rosnado: ['v:morto_gemido|2.2', 'm:grunhido_13|2.4'], ataque: ['v:morto_mordida', 'v:ossos_estalando|1.0'],
                 dor: ['v:osso_quebra'], morte: ['m:grunhido_11'], camadaMorte: 'v:ossos_estalando' },
    rastejador:{ rosnado: ['v:rastejador_rosnado|2.2', 'm:grunhido_20|2.2'], ataque: ['m:grunhido_18', 'm:grunhido_2'],
                 dor: ['m:grunhido_14|0.8'], morte: ['v:queda_corpo'], camadaMorte: 'm:grunhido_18' },
    ceifador:  { rosnado: ['v:ceifador_tagarela|2', 'v:ceifador_rugido|2'], ataque: ['v:ceifador_guincho|1.4', 'v:ceifador_bip'],
                 dor: ['v:ceifador_bip|0.5'], morte: ['v:ceifador_tagarela|2.2'], tomMorte: 0.75 },
    inseto:    { rosnado: ['v:mosca_1|1.6', 'v:mosca_2'], ataque: ['v:asas_vespa'], dor: ['v:gosma_curta'], morte: ['v:gosma_2'] },
    morcego:   { rosnado: ['v:morcego_guincho', 'v:morcego_grito_1|1.1'], ataque: ['v:morcego_grito_2|0.9'], dor: ['v:morcego_guincho|0.5'],
                 morte: ['v:morcego_grito_1|1.0'], tomMorte: 0.8 },
    alado:     { rosnado: ['v:alado_grito', 'v:alado_guincho|1.6'], ataque: ['v:alado_guincho|1.2'], dor: ['v:alado_grito|0.6'], morte: ['v:alado_morte|2'] },
    gargula:   { rosnado: ['v:alado_guincho|1.8', 'v:pedra_arrasta'], ataque: ['v:ceifador_guincho|1.2', 'v:pedra_arrasta'], dor: ['v:pedra_arrasta|0.6'],
                 morte: ['v:pedra_desaba|2.2'], tomRosnado: 0.72 },
    construto: { rosnado: ['v:construto_rugido'], ataque: ['s:metal_clang', 'v:construto_rugido|0.9'], dor: ['s:metal_clang'], morte: ['s:metal_rangido|2.2'],
                 camadaMorte: 'v:construto_rugido' },
    mutante:   { rosnado: ['m:grunhido_15|2.2', 'v:morto_gemido|2'], ataque: ['v:morto_mordida', 'm:grunhido_13|1.4'], dor: ['m:grunhido_11|0.8'],
                 morte: ['v:gosma_3|1.2'], camadaMorte: 'm:grunhido_15' },
    abominacao:{ rosnado: ['v:afogado_rosnado|2.4', 'v:afogado_gorgolejo|2.6'], ataque: ['v:umido_rosnado_curto', 'm:grunhido_6|1.4'],
                 dor: ['v:afogado_gorgolejo|1.0'], morte: ['m:grunhido_6'], camadaMorte: 'v:gosma_3' },
    afogado:   { rosnado: ['v:afogado_gorgolejo|2.6', 'm:grunhido_6'], ataque: ['v:afogado_rosnado|1.4'], dor: ['v:afogado_gorgolejo|0.8'],
                 morte: ['v:afogado_gorgolejo|2.8'], tomMorte: 0.85 },
    carniceiro:{ rosnado: ['v:carniceiro_rosnado_1|2.4', 'v:carniceiro_rosnado_2|2.4'], ataque: ['v:carniceiro_ataque_1', 'v:carniceiro_ataque_2'],
                 dor: ['v:carniceiro_ataque_2'], morte: ['v:carniceiro_morte|2.4'], duplo: 0.78 },
    tecelao:   { rosnado: ['m:grunhido_12', 'm:grunhido_9|2.2'], ataque: ['m:grunhido_19|1.4'], dor: ['m:grunhido_2|0.7'], morte: ['v:gosma_3|1.2'], camadaMorte: 'm:grunhido_12' },
    fera:      { rosnado: ['v:fera_rosnado_1', 'v:fera_rosnado_2'], ataque: ['v:fera_rugido_1|1.8', 'v:fera_rugido_2'], dor: ['v:fera_rosnado_2|0.7'],
                 morte: ['v:fera_morte|3'] },
    verme:     { rosnado: ['v:verme_tremor|2.4', 'v:rugido_profundo|2.2'], ataque: ['v:gigante_rosnado|1.6'], dor: ['v:verme_rastejo|0.8'],
                 morte: ['v:verme_tremor|3.2'], camadaMorte: 'v:gosma_3', tomAtaque: 0.72 },
    besouro:   { rosnado: ['v:besouro_estalo|1.4', 'v:aranha_estalos|1.0'], ataque: ['v:besouro_estalo|0.8', 'v:cristal_sino|1.0'], dor: ['v:cristal_sino|0.6'],
                 morte: ['s:vidro'], camadaMorte: 'v:cristal_sino', tomRosnado: 1.35 },
    golem:     { rosnado: ['v:rugido_profundo|2.2', 'v:pedra_arrasta'], ataque: ['v:pedra_desaba|1.2'], dor: ['v:pedra_arrasta|0.6'], morte: ['v:pedra_desaba|2.6'],
                 tomRosnado: 0.85 },
    gigante:   { rosnado: ['v:gigante_rosnado', 'm:ataque_3'], ataque: ['v:gigante_rugido|2', 'm:ataque_4|2'], dor: ['v:gigante_rosnado|0.9'],
                 morte: ['v:carniceiro_morte|2.8'], tomMorte: 0.75 },
    raiz:      { rosnado: ['m:grunhido_16|2.6', 'v:verme_tremor|2.4'], ataque: ['v:rugido_profundo|1.6', 'v:pedra_arrasta'], dor: ['m:grunhido_16|1'],
                 morte: ['v:verme_tremor|3.2'], camadaMorte: 'm:grunhido_16' },
    humano:    { rosnado: ['v:humano_alerta', 'v:humano_esforco_1|1.0'], ataque: ['v:humano_esforco_2|0.8', 'v:humano_grunhido', 'v:humano_esforco_1|0.7'],
                 dor: ['v:humano_dor_1|1.0', 'v:humano_dor_2|0.9'], morte: ['v:humano_morte_1', 'v:humano_morte_2'], chanceAtaque: 0.6 },
    silencio:  { rosnado: [], ataque: [], dor: [], morte: [] },     // humanas sem voz própria ainda: melhor calar que usar voz errada
  };

  // espécie (sprite do bestiário ou atlas do gigante) -> [kit, tom]
  V.VOZ_DE = {
    wolf: ['lobo', 1], lobo_espinho: ['lobo', 1.2],
    demonio: ['choro', 1], demonio_umido: ['demonio', 1],
    aranha: ['aranha', 1], aranha_umida: ['aranha', 1.15], aracnideo_fungo: ['aranha', 0.9], aranha_braco: ['aranha', 0.78],
    mulher: ['dama', 0.86], dama_aranha: ['dama', 1.06],
    esqueleto_carne: ['morto', 1], rastejador_osso: ['morto', 1.18],
    rastejador: ['rastejador', 1], ceifador: ['ceifador', 1],
    inseto_umido: ['inseto', 1], inseto_deserto: ['inseto', 1.3],
    morcego_fungo: ['morcego', 1], besta_voadora: ['alado', 1], criatura_voadora: ['gargula', 1],
    construto_lab: ['construto', 1], mutante_lab: ['mutante', 1],
    abominacao: ['abominacao', 1], afogado: ['afogado', 1],
    duas_cabecas: ['carniceiro', 1], colosso: ['carniceiro', 0.8], tecelao_gore: ['tecelao', 1],
    fera_deserto: ['fera', 1], verme_duna: ['verme', 1], besouro_cristal: ['besouro', 1], golem_runa: ['golem', 1],
    coletivo_chefe: ['mutante', 0.75], casca_roxa_chefe: ['golem', 0.7],
    'gig:alfa': ['gigante', 1], 'gig:guardiao': ['golem', 0.66], 'gig:centopeia': ['abominacao', 0.62],
    'gig:marcada': ['fera', 0.74], 'gig:raiz': ['raiz', 1], 'gig:tecelao': ['dama', 0.68],
  };
  // humanas armadas (duelistas, ladras): sem voz até termos uma voz feminina de luta
  V.VOZ_HUMANAS = { elysia_onsep: 1, isis_boamek: 1 };
})(window.V);
