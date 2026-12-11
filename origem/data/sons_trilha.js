window.V = window.V || {};
// Trilha nova (11/12/2026): faixas do Pixabay, todas sob a Pixabay Content License (uso comercial livre, sem
// atribuição obrigatória; proibido revender o arquivo isolado). Feitas por pessoas (nenhuma marcada "AI generated").
// Preparadas por tools/prepara_audio.py: volume médio igualado às faixas antigas, laço emendado com crossfade de 3 s
// (loopStart/loopEnd) e MP3 112 kbps. Catálogo e licença de cada arquivo em V.SONS_LICENCAS (mostrado nos créditos).
(function (V) {
  const S = V.SONS; if (!S) return;
  const M = (file, dur, ls, le, vol) => ({ file: 'assets/audio/musica/' + file + '.mp3', loop: true, vol: vol || 0.6, dur, loopStart: ls, loopEnd: le });
  Object.assign(S.musica, {
    chefe_dark_epic: M('chefe_dark_epic', 148.021, 3.0251, 148.0438),
    chefe_epic_fight: M('chefe_epic_fight', 58.476, 3.0251, 58.4989),
    chefe_to_the_death: M('chefe_to_the_death', 203.006, 3.0251, 203.0288),
    combate_action_battle: M('combate_action_battle', 83.743, 3.0251, 83.7661, 0.55),
    combate_raw_combat: M('combate_raw_combat', 40.586, 3.0251, 40.6091, 0.55),
    valfendra_reinos: M('valfendra_reinos', 137.152, 3.0251, 137.1746),
    cidade_fundo: M('cidade_fundo', 109.568, 3.0251, 109.5915),
    taverna_cidade: M('taverna_cidade', 154.991, 3.0251, 155.0138),
    interior_ambiente: M('interior_ambiente', 218.257, 3.0251, 218.2802),
    horror_ambiente: M('horror_ambiente', 147.693, 3.0251, 147.7164),
    horror_paisagem: M('horror_paisagem', 181.113, 3.0251, 181.1361),
    drone_ambiente: M('drone_ambiente', 239.819, 3.0251, 239.8421),
    fogueira_estrelas: M('fogueira_estrelas', 254.284, 3.0251, 254.3073),
    fogueira_eremita: M('fogueira_eremita', 129.344, 3.0251, 129.3669),
    drama_cordas: M('drama_cordas', 127.35, 3.0251, 127.3731),
    mapa_historias: M('mapa_historias', 128.981, 3.0251, 129.0043, 0.5),
    tcg_tema: M('tcg_tema', 77.231, 3.0251, 77.2539),
    tcg_fantasia: M('tcg_fantasia', 93.942, 3.0251, 93.9647),
    tcg_colecao: M('tcg_colecao', 111.995, 3.0251, 112.0177),
    tcg_duelo: M('tcg_duelo', 109.076, 3.0251, 109.0989),
  });
  S.ui = S.ui || {};
  Object.assign(S.ui, {
    vitoria_fanfarra: { file: 'assets/audio/ui/vitoria_fanfarra.mp3', vol: 0.8, dur: 2.427 },
    derrota_eco: { file: 'assets/audio/ui/derrota_eco.mp3', vol: 0.8, dur: 5.023 },
    derrota_gameover: { file: 'assets/audio/ui/derrota_gameover.mp3', vol: 0.8, dur: 1.935 },
  });
  // regiões novas e trocas (as antigas continuam no catálogo; nada foi apagado)
  Object.assign(S.regioes, {
    valfendra: { musica: 'valfendra_reinos', amb: ['floresta_1'] },
    valfendra_noite: { musica: 'cidade_fundo', amb: ['vento_1'] },
    ruinas: { musica: 'horror_ambiente', amb: ['vento_2'] },                       // antes exploracao_7 (7 dB mais alta, laço de 9 s)
    cavernas: { musica: 'drone_ambiente', amb: ['caverna_3', 'caverna_4', 'caverna_5'] },
    laboratorio: { musica: 'exploracao_8', amb: ['caverna_2'] },                   // antes pedia amb/tensao_3, que não existe
    taverna: { musica: 'taverna_cidade', amb: ['fogo'] },
    interiores_b: { musica: 'interior_ambiente' },
    coliseu_duelo: 'chefe_epic_fight',                                             // antes chefe_2 (laço de 8 s)
    acampamento_fogueira: { musica: 'fogueira_estrelas', amb: ['fogueira'] },
    fogueira_b: { musica: 'fogueira_eremita', amb: ['fogueira'] },
    mapa: 'mapa_historias',
    combate_a: 'combate_action_battle', combate_b: 'combate_raw_combat',
    chefe_a: 'chefe_dark_epic', chefe_b: 'chefe_to_the_death', chefe_c: 'chefe_epic_fight',
    drama: 'drama_cordas', horror: 'horror_paisagem',
  });
  if (S.musica.exploracao_9) S.musica.exploracao_9.vol = 0.45;     // estava ~4 dB acima das outras
  if (S.musica.exploracao_7) S.musica.exploracao_7.vol = 0.27;     // estava ~7 dB acima (fica no catálogo, fora de uso)
  if (S.amb && S.amb.deserto_1) S.amb.deserto_1.vol = 0.12;        // ~12 dB acima dos outros desertos
  if (S.amb && S.amb.caverna_1) S.amb.caverna_1.vol = 0.9;         // quase inaudível

  const PCL = 'Pixabay Content License (https://pixabay.com/service/license-summary/)';
  const L = (arq, titulo, autor, id, url) => ({ arq, titulo, autor, id, url: 'https://pixabay.com/' + url, fonte: 'Pixabay', licenca: PCL, comercial: true, atribuicao: false, restricao: 'não revender/redistribuir o arquivo isolado', baixado: '2026-12-11' });
  V.SONS_LICENCAS = [
    L('musica/chefe_dark_epic.mp3', 'Dark Epic', 'NastelBom', 487720, 'music/adventure-dark-epic-487720/'),
    L('musica/chefe_epic_fight.mp3', 'Epic Fight', 'Alec_Koff', 487416, 'music/adventure-epic-fight-487416/'),
    L('musica/chefe_to_the_death.mp3', 'To The Death', 'Junipersona', 159171, 'music/video-games-to-the-death-159171/'),
    L('musica/combate_action_battle.mp3', 'Action Battle', 'Kulakovka', 268916, 'music/suspense-action-battle-268916/'),
    L('musica/combate_raw_combat.mp3', 'Raw Combat (loopable)', 'JoelFazhari', 7583, 'music/introoutro-raw-combat-loopable-action-thriller-mood-7583/'),
    L('musica/valfendra_reinos.mp3', 'Medieval Kingdoms', 'BlenderTimer', 598387, 'music/adventure-medieval-kingdoms-598387/'),
    L('musica/cidade_fundo.mp3', 'Medieval Background', 'DELOSound', 351307, 'music/main-title-medieval-background-351307/'),
    L('musica/taverna_cidade.mp3', 'Medieval city/tavern ambient', 'DeusLower', 235876, 'music/folk-medieval-citytavern-ambient-235876/'),
    L('musica/interior_ambiente.mp3', 'Fantasy Medieval Ambient', 'DeusLower', 237371, 'music/folk-fantasy-medieval-ambient-237371/'),
    L('musica/horror_ambiente.mp3', 'Ambient Horror', 'leberch', 518292, 'music/ambient-ambient-horror-518292/'),
    L('musica/horror_paisagem.mp3', 'Horror Soundscape', 'Sub_Clair', 641063, 'music/horror-scene-horror-soundscape-641063/'),
    L('musica/drone_ambiente.mp3', 'Drone Ambient', 'AtlasAudio', 518685, 'music/ambient-drone-ambient-518685/'),
    L('musica/fogueira_estrelas.mp3', 'Rest under the stars', 'Dummy_Daniel', 442620, 'music/adventure-rest-under-the-stars-442620/'),
    L('musica/fogueira_eremita.mp3', 'The Hermit -nostalgic ancient harp-', 'HarumachiMusic', 259286, 'music/folk-the-hermit-nostalgic-ancient-harp-259286/'),
    L('musica/drama_cordas.mp3', 'Sad Strings', 'leberch', 254397, 'music/modern-classical-sad-strings-254397/'),
    L('musica/mapa_historias.mp3', 'Ancient Stories -mystical harp solo-', 'HarumachiMusic', 242936, 'music/modern-classical-ancient-stories-mystical-harp-solo-242936/'),
    L('musica/tcg_tema.mp3', 'Toward the Mountains! Epic Adventure Music', 'JoelFazhari', 7581, 'music/main-title-toward-the-mountains-epic-adventure-music-7581/'),
    L('musica/tcg_fantasia.mp3', 'Fantasy', 'NastelBom', 454036, 'music/main-title-fantasy-454036/'),
    L('musica/tcg_colecao.mp3', 'Magic In the Air', 'geoffharvey', 43177, 'music/main-title-magic-in-the-air-43177/'),
    L('musica/tcg_duelo.mp3', 'War Game', 'PaulYudin', 158615, 'music/main-title-war-game-158615/'),
    L('ui/vitoria_fanfarra.mp3', 'Brass Fanfare', 'Universfield', 144755, 'sound-effects/film-special-effects-brass-fanfare-144755/'),
    L('ui/derrota_eco.mp3', 'Dramatic synth echo', 'freesound_community', 43970, 'sound-effects/film-special-effects-dramatic-synth-echo-43970/'),
    L('ui/derrota_gameover.mp3', 'Game Over', 'Alphix', 417465, 'sound-effects/musical-game-over-417465/'),
  ];
})(window.V);
