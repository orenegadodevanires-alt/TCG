window.V = window.V || {};
// Cutscenes (src/cutscene.js). Ilustrações em assets/cutscenes/<nome>/; áudio só do próprio projeto.
// Abertura "O Nascimento de Zero" — cânone: Zero é o "Sujeito 0" de um programa Fozag (DOS; ROT 7, 46, 109–112);
// em público era "filho do General" (CANONE_EXPANSAO §6); o envio ao deserto foi ordem de Ludo (DOS p.203).
// As cenas mostram fragmentos sem explicar (a revelação continua sendo da campanha, Cap. III–IV).
V.CUTSCENES = {
  nascimento: {
    planos: [
      { img: 'assets/cutscenes/nascimento/c1.webp', dur: 6.5, entra: 'fade', fx: 'luz', de: { x: 0.5, y: 0.5, z: 1.0 }, ate: { x: 0.5, y: 0.45, z: 1.45 }, texto: 'Antes do nome, havia um número.', musica: 'musica/tensao_2', volMusica: 0.45, amb: 'amb/caverna_3', volAmb: 0.35 },
      { img: 'assets/cutscenes/nascimento/c2.webp', dur: 6, entra: 'clarao', fx: 'luz', de: { x: 0.5, y: 0.4, z: 1.0 }, ate: { x: 0.5, y: 0.55, z: 1.35 }, texto: 'Observado. Medido. Anotado.' },
      { img: 'assets/cutscenes/nascimento/c3.webp', dur: 6.5, entra: 'clarao', fx: 'poeira', de: { x: 0.25, y: 0.5, z: 1.35 }, ate: { x: 0.8, y: 0.45, z: 1.35 }, texto: 'Em público, "o filho do General".', amb: null },
      { img: 'assets/cutscenes/nascimento/c4.webp', dur: 8, entra: 'fade', fx: 'areia', de: { x: 0.22, y: 0.6, z: 1.5 }, ate: { x: 0.5, y: 0.5, z: 1.0 }, texto: 'Até que o General decidiu: o deserto.', musica: null, amb: 'amb/vento_2', volAmb: 0.7 },
      { img: 'assets/cutscenes/nascimento/c5.webp', dur: 6, entra: 'fade', fx: 'areia', de: { x: 0.5, y: 0.5, z: 1.0 }, ate: { x: 0.53, y: 0.45, z: 1.3 }, amb: 'amb/deserto_2', volAmb: 0.6 },
      { img: 'assets/cutscenes/nascimento/c6.webp', dur: 8, entra: 'fade', fx: 'areia', de: { x: 0.66, y: 0.6, z: 1.7 }, ate: { x: 0.5, y: 0.5, z: 1.0 }, texto: 'Campo de Descarte Fozag. Deserto das Areias Cortantes.', musica: 'musica/exploracao_1', volMusica: 0.4 },
    ],
  },
};

// "A Guerra e as Áreas de Caça" (12/11, Operação Cutscene Cinematográfica). Toca na primeira chegada a uma
// Área de Caça da Torre, antes de soltar o controle. Decisão do autor para esta cena: TÍTULOS SIM, NOMES NÃO
// (Guerra do Milênio, Valquírias Celestiais, Lord das Trevas, Véu Celestial; sem Nokarion, Asmerya,
// Val'Zaruun, Abyssol nem dragões). Cânone das cores: Vanberk dourado e branco, Onsep verde-escuro e prata,
// Fozag preto e carmesim (CANONE_EXPANSAO §poderes). Ilustrações: Claude Imagine (z-image), 10 créditos grátis.
// Vídeos (Runway) entram depois: basta pôr video: G_ + 'v01.mp4' em cada plano (src/cutscene.js já toca e cai
// na ilustração se falhar). Narração: legendas (voz depois).
const G_ = 'assets/cutscenes/guerra/';
V.CUTSCENES.guerra = {
  titulo: 'A Guerra e as Áreas de Caça',
  planos: [
    { img: G_ + 'c01.webp', dur: 10, entra: 'fade', fx: 'brasas', tremor: 3, tremorPulso: 2.2, de: { x: 0.62, y: 0.38, z: 1.32 }, ate: { x: 0.42, y: 0.52, z: 1.05 },
      texto: 'Na Guerra do Milênio, as Valquírias Celestiais enfrentaram o Lord das Trevas: uma presença que nenhum exército dos homens podia deter.', musica: 'musica/igreja', volMusica: 0.5, amb: 'amb/vento_2', volAmb: 0.35, som: 'sfx/especial_3' },
    { img: G_ + 'c02.webp', dur: 10, entra: 'clarao', fx: 'celeste', foco: 0.5, pulso: [255, 225, 150, 0.10, 4], de: { x: 0.5, y: 0.62, z: 1.05 }, ate: { x: 0.5, y: 0.42, z: 1.3 },
      texto: 'Para contê-lo, elas deram tudo o que eram. O Lord das Trevas não foi destruído. Foi selado.', musica: 'musica/tensao_2', volMusica: 0.45 },
    { img: G_ + 'c03.webp', dur: 11, entra: 'fade', fx: 'celeste', foco: 0.5, pulso: [255, 220, 140, 0.06, 1.6], de: { x: 0.5, y: 0.75, z: 1.3 }, ate: { x: 0.5, y: 0.35, z: 1.08 },
      texto: 'Assim nasceu o Véu Celestial, a barreira entre Valfendra e o que ficou do outro lado. Um selo é força em equilíbrio. E todo equilíbrio se desgasta.' },
    { img: G_ + 'c04.webp', dur: 10, entra: 'corte', fx: 'fenda', foco: 0.45, tremor: 2.5, tremorPulso: 5, pulso: [140, 60, 230, 0.08, 7], de: { x: 0.3, y: 0.5, z: 1.25 }, ate: { x: 0.55, y: 0.45, z: 1.12 },
      texto: 'Onde o Véu cede, o mundo se rasga. Não são portais de viagem: são feridas abertas, que ninguém abriu e que ninguém controla.', musica: 'musica/tensao_4', volMusica: 0.5, amb: 'amb/caverna_3', volAmb: 0.4, som: 'sfx/especial_6' },
    { img: G_ + 'c05.webp', dur: 10, entra: 'clarao', fx: 'brasas', tremor: 2, de: { x: 0.5, y: 0.3, z: 1.35 }, ate: { x: 0.55, y: 0.65, z: 1.08 },
      texto: 'Por elas atravessam criaturas e forças corrompidas. Nem todas vêm do mesmo lugar, mas todas chegam às estradas, às aldeias e às cidades.', musica: 'musica/chefe_2', volMusica: 0.42, amb: 'amb/fogo', volAmb: 0.35 },
    { img: G_ + 'c06.webp', dur: 12, entra: 'fade', fx: 'celeste', foco: 0.25, de: { x: 0.25, y: 0.55, z: 1.4 }, ate: { x: 0.75, y: 0.5, z: 1.4 },
      texto: 'Os Vanberk erguem runas e selos de purificação para conter a corrupção. Os Onsep estudam essas forças para compreendê-las e neutralizá-las. Nem sempre concordaram sobre o caminho.', musica: 'musica/interiores', volMusica: 0.45, amb: null },
    { img: G_ + 'c07.webp', dur: 11, entra: 'corte', fx: 'poeira', tremor: 3.5, tremorPulso: 3, de: { x: 0.5, y: 0.4, z: 1.3 }, ate: { x: 0.5, y: 0.55, z: 1.04 },
      texto: 'E quando a ameaça tem dentes, chamam os Fozag. O clã dos caçadores rastreia, cerca e abate aquilo que soldado nenhum consegue enfrentar.', musica: 'musica/chefe_1', volMusica: 0.5, som: 'sfx/espada_impacto' },
    { img: G_ + 'c08.webp', dur: 10, entra: 'fade', fx: 'brasas', de: { x: 0.7, y: 0.4, z: 1.3 }, ate: { x: 0.45, y: 0.6, z: 1.06 },
      texto: 'Valfendra não pode esperar que as criaturas cheguem às muralhas. A defesa precisa estar onde a ameaça está.', musica: 'musica/tensao_3', volMusica: 0.45, amb: 'amb/vento_1', volAmb: 0.3 },
    { img: G_ + 'c09.webp', dur: 11, entra: 'fade', fx: 'areia', de: { x: 0.2, y: 0.55, z: 1.35 }, ate: { x: 0.65, y: 0.5, z: 1.15 },
      texto: 'Por isso existem as Áreas de Caça: regiões vigiadas onde os caçadores encontram as criaturas antes que elas encontrem as cidades.', musica: 'musica/exploracao_9', volMusica: 0.45, amb: 'amb/deserto_2', volAmb: 0.45 },
    { img: G_ + 'c10.webp', dur: 12, entra: 'fade', fx: 'fenda', foco: 0.4, tremor: 2.5, tremorPulso: 1.3, pulso: [200, 30, 30, 0.07, 1.2], de: { x: 0.3, y: 0.6, z: 1.08 }, ate: { x: 0.62, y: 0.38, z: 1.35 },
      texto: 'A guerra antiga não terminou. O Véu ainda resiste... mas algo do outro lado continua esperando.', musica: 'musica/tensao_2', volMusica: 0.55, amb: 'amb/vento_2', volAmb: 0.4 },
  ],
};
V.CUTSCENES.nascimento.titulo = 'O Nascimento de Zero';
