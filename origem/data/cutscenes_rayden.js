window.V = window.V || {};
// Cutscenes do fim do Capítulo I (pedido do autor, 19/11/2026; roteiro em docs/roteiros/cutscenes_cap1_rayden.md).
// Pranchas: o próprio jogo encena cada plano (salas, sprites novos de Zero 6–8 anos, Rayden, Mestre, soldados e
// criaturas; tools/cutscenes/gera.js) e tools/cutscenes/trata.py dá cor e luz; os closes de rosto (olhos de Zero,
// Rayden ferido e Rayden no castigo) e o Livro da Guarda são ilustrações geradas (créditos grátis).
//
// Onde tocam:
//   rayden_cerco    (etapa 34 → 35) quando o Ceifador da emboscada cai: Rayden protege Zero, fica cercado e é
//                   ferido; Zero o salva. Volta ao jogo: Rayden acompanha Zero de volta ao Posto (a fala da
//                   chegada é "Fala você. Eu mal consigo ficar de pé.").
//   rayden_castigo  (etapa 36) ao falar com o Mestre: arrastam Rayden e quebram as pernas dele.
//   centelha        (37 → 38) emenda: Zero explode em Frenesi e pega só as katares. Volta ao jogo com as katares
//                   na mão; as armas que ele usava ficam no chão do pátio (e continuam lá, salvas).
//   um_ano          (40 → 41) depois da flecha envenenada: o ano sozinho na Guarda Fozag e "1 ANO DEPOIS".
(function (V) {
  'use strict';
  const D = 'assets/cutscenes/';
  const P = (cena, n, o) => Object.assign({ img: D + cena + '/' + n + '.webp' }, o);
  V.CUTSCENES = V.CUTSCENES || {};

  V.CUTSCENES.rayden_cerco = {
    titulo: 'Encurralado',
    planos: [
      P('rayden_cerco', 'c01', { dur: 5, entra: 'fade', fx: 'areia', de: { x: 0.5, y: 0.55, z: 1.0 }, ate: { x: 0.45, y: 0.52, z: 1.18 }, texto: 'O Ceifador cai. A garra ainda corta o ar.', musica: 'musica/tensao_3', volMusica: 0.45, amb: 'amb/vento_1', volAmb: 0.35, som: 'sfx/swoosh_2' }),
      P('rayden_cerco', 'c02', { dur: 4, entra: 'clarao', fx: 'poeira', tremor: 3, de: { x: 0.55, y: 0.55, z: 1.25 }, ate: { x: 0.5, y: 0.55, z: 1.08 }, texto: 'Rayden: Zero, abaixa!', som: 'sfx/espada_impacto' }),
      P('rayden_cerco', 'c03', { dur: 6, entra: 'corte', fx: 'areia', de: { x: 0.35, y: 0.55, z: 1.25 }, ate: { x: 0.65, y: 0.55, z: 1.25 }, texto: 'Das pedras saem mais três. Não vieram atrás de Zero.', som: 'amb/monstro_comendo_1' }),
      P('rayden_cerco', 'c04', { dur: 6, entra: 'corte', fx: 'brasas', tremor: 2, tremorPulso: 3, de: { x: 0.5, y: 0.5, z: 1.2 }, ate: { x: 0.5, y: 0.56, z: 1.04 }, texto: 'Rayden aguenta de costas para a pedra. Um golpe por vez.', som: 'sfx/aco' }),
      P('rayden_cerco', 'c05', { dur: 3.5, entra: 'clarao', tremor: 4, pulso: [170, 10, 10, 0.16, 6], de: { x: 0.5, y: 0.5, z: 1.04 }, ate: { x: 0.52, y: 0.48, z: 1.14 }, som: 'sfx/facada' }),
      P('rayden_cerco', 'c06', { dur: 6, entra: 'corte', fx: 'poeira', tremor: 3, tremorPulso: 4, de: { x: 0.42, y: 0.58, z: 1.3 }, ate: { x: 0.55, y: 0.52, z: 1.05 }, texto: 'Zero não pensa. Corre.', som: 'sfx/espada_final' }),
      P('rayden_cerco', 'c07', { dur: 8, entra: 'fade', fx: 'areia', de: { x: 0.5, y: 0.52, z: 1.2 }, ate: { x: 0.5, y: 0.5, z: 1.0 }, texto: 'Rayden: Foi de raspão... Me leva de volta ao posto. Devagar.', musica: 'musica/tensao_2', volMusica: 0.35 }),
    ],
  };

  V.CUTSCENES.rayden_castigo = {
    titulo: 'Fraqueza Não É Permitida',
    planos: [
      P('rayden_castigo', 'c01', { dur: 6, entra: 'fade', fx: 'luz', de: { x: 0.45, y: 0.55, z: 1.0 }, ate: { x: 0.5, y: 0.5, z: 1.15 }, texto: 'Zero: Ele está ferido. Precisa de ajuda.', musica: 'musica/tensao_2', volMusica: 0.5, amb: 'amb/vento_2', volAmb: 0.3 }),
      P('rayden_castigo', 'c02', { dur: 6, entra: 'corte', de: { x: 0.5, y: 0.6, z: 1.2 }, ate: { x: 0.5, y: 0.5, z: 1.05 }, texto: 'Mestre Fozag: Fraqueza não é permitida. Quem se fere por outro falhou duas vezes.', som: 'sfx/metal_rangido' }),
      P('rayden_castigo', 'c03', { dur: 5, entra: 'corte', fx: 'poeira', de: { x: 0.4, y: 0.55, z: 1.15 }, ate: { x: 0.6, y: 0.55, z: 1.15 }, texto: 'Mestre Fozag: Tratamento negado. Tragam o exilado.', som: 'sfx/portao_grade_1' }),
      P('rayden_castigo', 'c04', { dur: 8, entra: 'fade', fx: 'areia', de: { x: 0.3, y: 0.58, z: 1.2 }, ate: { x: 0.7, y: 0.58, z: 1.2 }, texto: 'Arrastam Rayden pelos braços. Os pés dele riscam a areia.', som: 'sfx/areia' }),
      P('rayden_castigo', 'c05', { dur: 6, entra: 'corte', de: { x: 0.5, y: 0.5, z: 1.05 }, ate: { x: 0.55, y: 0.55, z: 1.22 }, texto: 'Mestre Fozag: Exilado que não para de pé não precisa das pernas. As duas.', som: 'sfx/aco' }),
      P('rayden_castigo', 'c06', { dur: 4.5, entra: 'corte', pulso: [160, 10, 10, 0.12, 2.6], de: { x: 0.5, y: 0.5, z: 1.03 }, ate: { x: 0.5, y: 0.45, z: 1.12 }, texto: 'Rayden: Zero... não olha.', musica: null }),
      P('rayden_castigo', 'c07', { dur: 1.3, entra: 'corte', tremor: 6, de: { x: 0.5, y: 0.45, z: 1.08 }, ate: { x: 0.5, y: 0.45, z: 1.0 }, som: 'sfx/ossos', volSom: 1 }),
      P('rayden_castigo', 'c08', { dur: 1.6, entra: 'corte', tremor: 5, texto: 'Um grito.', som: 'sfx/grito_npc', volSom: 1 }),
      P('rayden_castigo', 'c09', { dur: 6, entra: 'fade', fx: 'poeira', de: { x: 0.5, y: 0.6, z: 1.25 }, ate: { x: 0.55, y: 0.52, z: 1.05 }, texto: 'O grito não para. Levam Rayden para a enfermaria.', som: 'sfx/grito_npc', volSom: 0.55 }),
      P('rayden_castigo', 'c10', { dur: 7, entra: 'fade', fx: 'luz', de: { x: 0.45, y: 0.7, z: 1.35 }, ate: { x: 0.45, y: 0.62, z: 1.1 }, texto: 'No chão, onde ele estava, ficaram as katares.', som: 'sfx/metal_clang' }),
    ],
  };

  V.CUTSCENES.centelha = {
    titulo: 'Primeira Centelha',
    planos: [
      P('centelha', 'c01', { dur: 6, entra: 'fade', fx: 'brasas', pulso: [190, 10, 10, 0.14, 4.5], de: { x: 0.5, y: 0.5, z: 1.0 }, ate: { x: 0.5, y: 0.46, z: 1.16 }, texto: 'Uma coisa quente sobe pelo peito. Não tem nome.', musica: null, amb: 'amb/fogo', volAmb: 0.25 }),
      P('centelha', 'c02', { dur: 6, entra: 'corte', fx: 'brasas', de: { x: 0.5, y: 0.62, z: 1.3 }, ate: { x: 0.5, y: 0.55, z: 1.1 }, texto: 'Zero não pega mais nada. Só as katares de Rayden.', som: 'sfx/aco' }),
      P('centelha', 'c03', { dur: 4.5, entra: 'clarao', fx: 'brasas', tremor: 4, pulso: [210, 40, 10, 0.12, 7], de: { x: 0.5, y: 0.55, z: 1.0 }, ate: { x: 0.5, y: 0.55, z: 1.22 }, musica: 'musica/chefe_1', volMusica: 0.55, som: 'sfx/aura' }),
      P('centelha', 'c04', { dur: 6, entra: 'corte', fx: 'brasas', pulso: [180, 10, 10, 0.1, 3], de: { x: 0.5, y: 0.5, z: 1.2 }, ate: { x: 0.5, y: 0.55, z: 1.02 }, texto: 'As lâminas estão frias. As mãos, não.', som: 'sfx/swoosh_3' }),
      P('centelha', 'c05', { dur: 5, entra: 'corte', fx: 'poeira', de: { x: 0.35, y: 0.55, z: 1.15 }, ate: { x: 0.62, y: 0.55, z: 1.15 }, texto: 'Mestre Fozag: Segurem o Sujeito.', som: 'sfx/metal_clang' }),
    ],
  };

  V.CUTSCENES.um_ano = {
    titulo: 'Um Ano',
    planos: [
      P('um_ano', 'c01', { dur: 7, entra: 'fade', fx: 'brasas', de: { x: 0.5, y: 0.55, z: 1.2 }, ate: { x: 0.5, y: 0.55, z: 1.02 }, texto: 'Zero acorda no frio. A fogueira ao lado ainda guarda brasa.', musica: 'musica/exploracao_9', volMusica: 0.45, amb: 'amb/fogueira', volAmb: 0.5 }),
      P('um_ano', 'c02', { dur: 7, entra: 'fade', fx: 'areia', de: { x: 0.6, y: 0.5, z: 1.15 }, ate: { x: 0.42, y: 0.5, z: 1.15 }, texto: 'Rayden não está mais lá. O cachecol continua no pescoço.', amb: 'amb/vento_2', volAmb: 0.45 }),
      P('um_ano', 'c03', { dur: 8, entra: 'fade', fx: 'luz', de: { x: 0.5, y: 0.45, z: 1.12 }, ate: { x: 0.5, y: 0.5, z: 1.0 }, texto: 'No Livro da Guarda, ao lado do número dele, alguém carimbou: apto.', som: 'sfx/papel_folhear' }),
      P('um_ano', 'c04', { dur: 8, entra: 'corte', fx: 'areia', de: { x: 0.5, y: 0.5, z: 1.0 }, ate: { x: 0.5, y: 0.5, z: 1.07 }, texto: 'Uma ordem por dia. Às vezes duas. Ninguém pergunta se ele voltou.', som: 'sfx/papel_notas' }),
      P('um_ano', 'c05', { dur: 8, entra: 'fade', fx: 'poeira', tremor: 2, tremorPulso: 3, de: { x: 0.5, y: 0.55, z: 1.08 }, ate: { x: 0.5, y: 0.5, z: 1.3 }, texto: 'Ele aprendeu a achar sombra antes de achar água, e água antes de achar caminho.', musica: 'musica/exploracao_1', volMusica: 0.42, som: 'sfx/espada_1' }),
      P('um_ano', 'c06', { dur: 8, entra: 'fade', fx: 'areia', de: { x: 0.6, y: 0.45, z: 1.3 }, ate: { x: 0.42, y: 0.58, z: 1.05 }, texto: 'A tempestade também ensina. Quem não aprende, não volta.', amb: 'amb/vento_1', volAmb: 0.65 }),
      P('um_ano', 'c07', { dur: 8, entra: 'fade', fx: 'brasas', de: { x: 0.45, y: 0.55, z: 1.3 }, ate: { x: 0.45, y: 0.55, z: 1.1 }, texto: 'As katares ainda são grandes demais. Ele cresce para dentro delas.', amb: 'amb/fogueira', volAmb: 0.5, som: 'sfx/forja_1' }),
      P('um_ano', 'c08', { dur: 8, entra: 'fade', fx: 'areia', de: { x: 0.5, y: 0.5, z: 1.0 }, ate: { x: 0.5, y: 0.45, z: 1.2 }, texto: 'O fogo era dele. A fome também.', amb: 'amb/deserto_2', volAmb: 0.5 }),
      P('um_ano', 'c09', { dur: 5, entra: 'fade', de: { x: 0.5, y: 0.5, z: 1.0 }, ate: { x: 0.5, y: 0.5, z: 1.04 } }),
    ],
  };
})(window.V);
