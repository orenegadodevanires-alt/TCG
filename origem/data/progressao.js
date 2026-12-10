window.V = window.V || {};
// Progressão no estilo Ragnarok Online (docs/PROPOSTA_RAGNAROK.md). Etapa 1: atributos (regras em
// src/economia.js) e o Juramento do Recomeço, item raro da Ordem que devolve os pontos para refazer a build.
(function (V) {
  'use strict';
  V.ITEMS.juramento_recomeco = { name: 'Juramento do Recomeço', type: 'consumivel', unico: true, valor: 0, preco: 350, usa: { recomeco: true },
    desc: 'Selo de cera da Ordem. "Dentro da Ordem, o passado não existe." Usar devolve todos os pontos de atributo para distribuir de novo.' };
  V.LOJAS = V.LOJAS || {};
  V.LOJAS.ordem_intendencia = { nome: 'Intendência da Ordem', vende: [{ id: 'juramento_recomeco', preco: 350, estoque: 1 }], compra: [], repoeHoras: 168 };
  const R = V.ROOMS && V.ROOMS.vf_ordem;
  if (R && !R.entities.some((e) => e.id === 'ordem_intendencia')) {
    R.entities.push({ type: 'ponto', id: 'ordem_intendencia', tx: 9, ty: 10, label: 'Intendência da Ordem', se: { aberto: 'ordem_atrio' },
      linhas: ['Um intendente mascarado guarda uma caixa de selos. Um por semana, para quem pode pagar.'], faz: { loja: 'ordem_intendencia' } });
  }
})(window.V);

// ---------- classes (etapa 2; refeitas na Operação 02, 12/11/2026: docs/AUDITORIA_CLASSES.md) ----------
// Três classes oficiais, uma por idade de Zero, e um título. A classe NÃO muda mais pela etapa do roteiro:
// muda só pela prova com o Oficial da Guarda Fozag (data/provas_guarda.js, src/classes.js). Cada classe tem
// nível de classe próprio, com XP própria (a mesma XP do nível de base), 1 ponto de técnica por nível e bônus
// de atributo em degraus que valem só enquanto Zero estiver nela (como o "job bonus" do Ragnarok).
// Fusão sem perda (decisão do autor): o Gatuno novo soma as técnicas e os níveis do Gatuno e do Mercenário
// antigos (9 + 9 pontos); o Mercenário novo recebe as técnicas do Algoz antigo e soma os níveis do Algoz e do
// Sicário antigos (14 + 14 pontos). O Sicário vira título (V.TITULOS): libera as técnicas do Sicário antigo.
// xpBase escolhido para que a XP total até o teto seja a mesma das classes antigas somadas (8 ≈ 2770/345,
// 15 ≈ 14262/965). Requisitos de prova: passo (primeira etapa do capítulo) e nível de base.
(function (V) {
  'use strict';
  V.CLASSES = {
    aprendiz: { nome: 'Aprendiz', idade: '6 anos', capitulo: 'I', passo: 1, nivel: 1, desde: 1, max: 10, xpBase: 10, skin: 'crianca',
      bonus: { forca: 1, vitalidade: 1 }, antigas: ['aprendiz'] },
    gatuno: { nome: 'Gatuno', idade: '8 anos', capitulo: 'III', passo: 71, nivel: 10, desde: 71, max: 19, xpBase: 8, skin: 'crianca_mascara',
      bonus: { forca: 2, agilidade: 4, vitalidade: 1, inteligencia: 1, destreza: 3 }, antigas: ['gatuno', 'mercenario'] },
    mercenario: { nome: 'Mercenário', idade: '10 anos', capitulo: 'V', passo: 121, nivel: 20, desde: 121, max: 70, maxBonus: 29, xpBase: 15, skin: 'dez',
      bonus: { forca: 3, agilidade: 5, vitalidade: 1, destreza: 4, sorte: 3 }, antigas: ['algoz', 'sicario'] },
  };
  V.ORDEM_CLASSES = ['aprendiz', 'gatuno', 'mercenario'];
  // Títulos: conquistas permanentes, não classes. O bônus do título é fixo e soma ao da classe
  // (diferença entre o "job bonus" do Sicário e o do Algoz antigos, para nada se perder).
  V.TITULOS = {
    sicario: { nome: 'Sicário', desc: 'O Sicário mais novo de Vaníres. Conquistado ao vencer Kael Koani no Coliseu, aos dez anos.', bonus: { agilidade: 1, vitalidade: 1, sorte: 1 } },
  };
  // Configuração anterior (até 11/11/2026), para a migração de salvamentos (src/tecnicas.js, TC.migra).
  V.CLASSES_ANTIGAS = {
    aprendiz: { desde: 1, max: 10 }, gatuno: { desde: 41, max: 10 }, mercenario: { desde: 71, max: 10 },
    algoz: { desde: 91, max: 15 }, sicario: { desde: 159, max: 15 },
  };
  V.ORDEM_ANTIGA = ['aprendiz', 'gatuno', 'mercenario', 'algoz', 'sicario'];

  // ---------- técnicas do Aprendiz e do Gatuno ----------
  // classe: classe que dá acesso; origem: classe antiga (antes da fusão); titulo: só com o título
  // tipo: passiva | ativa | alternavel; missao: etapa em que a técnica é aprendida pela história (não custa ponto)
  // energia/recarga por nível (n); arma: kinds de arma exigidos
  V.TECNICAS = {
    instinto: { classe: 'aprendiz', nome: 'Instinto do Deserto', max: 9, tipo: 'passiva',
      desc: (n) => 'Fome e sede caem ' + 3 * n + '% mais devagar e a vida máxima sobe ' + n + '. O deserto ensina primeiro a durar.' },
    atadura: { classe: 'aprendiz', nome: 'Atadura', max: 1, tipo: 'ativa', missao: 12, energia: () => 25, recarga: () => 25,
      desc: () => 'Rayden ensinou: um pano apertado no lugar certo. Recupera 12% da vida.' },
    golpe_gemeo: { classe: 'gatuno', nome: 'Golpe Gêmeo', max: 10, tipo: 'passiva', arma: ['dagger'],
      desc: (n) => 'Com adaga, ' + 5 * n + '% de chance de o golpe sair duplo.' },
    passo_areia: { classe: 'gatuno', nome: 'Passo de Areia', max: 10, tipo: 'passiva',
      desc: (n) => '+' + n + '% de esquiva (somada à da AGI e da SOR).' },
    mao_leve: { classe: 'gatuno', nome: 'Mão Leve', max: 10, tipo: 'ativa', energia: () => 10, recarga: () => 1.5,
      desc: (n) => 'Furta um item do que o monstro à frente carrega. Chance ' + (4 + 6 * n) + '% + metade da DES. Um furto por monstro; chefes não se deixam furtar.' },
    sumir_areia: { classe: 'gatuno', nome: 'Sumir na Areia', max: 10, tipo: 'alternavel', req: { mao_leve: 5 }, energia: () => 10, recarga: () => 1,
      desc: (n) => 'Zero se enterra na areia e some. Monstros comuns perdem a pista (os farejadores e os chefes não). Gasta ' + (4 - 0.3 * n).toFixed(1) + ' de energia por segundo. Escondido, não anda. Atacar, usar a técnica de novo ou levar golpe desfaz.' },
    ferrao: { classe: 'gatuno', nome: 'Ferrão', max: 10, tipo: 'ativa', energia: (n) => 12, recarga: () => 2,
      desc: (n) => 'Golpe com veneno: +' + Math.round(1.5 * n) + ' de dano e ' + (10 + 4 * n) + '% de chance de envenenar.' },
    raiz_limpa: { classe: 'gatuno', nome: 'Raiz Limpa', max: 1, tipo: 'ativa', req: { ferrao: 3 }, energia: () => 15, recarga: () => 8,
      desc: () => 'Mastigar a raiz amarga certa: tira o veneno do corpo.' },
    recuo: { classe: 'gatuno', nome: 'Recuo', max: 1, tipo: 'ativa', missao: 41, energia: () => 8, recarga: () => 1.2,
      desc: () => 'Salto rápido para trás, sem levar golpe no meio.' },
    areia_olhos: { classe: 'gatuno', nome: 'Areia nos Olhos', max: 1, tipo: 'ativa', missao: 43, energia: () => 9, recarga: () => 4,
      desc: () => 'Golpe com punhado de areia: 130% de dano e 30% de chance de cegar (o monstro quase não vê por 6 s).' },
    pedra: { classe: 'gatuno', nome: 'Pedra', max: 1, tipo: 'ativa', missao: 44, energia: () => 6, recarga: () => 1.5,
      desc: () => 'Atira uma pedra: 12 de dano fixo, sempre acerta, pequena chance de atordoar.' },
  };
  // ---------- Gatuno (8 anos), parte vinda do Mercenário antigo ----------
  const K = ['katar'];
  Object.assign(V.TECNICAS, {
    mao_direita: { classe: 'gatuno', origem: 'mercenario', nome: 'Mão Direita', max: 5, tipo: 'passiva',
      desc: (n) => 'Com duas lâminas (arma + segunda arma), a da mão direita bate ' + (50 + 10 * n) + '%.' },
    mao_esquerda: { classe: 'gatuno', origem: 'mercenario', nome: 'Mão Esquerda', max: 5, tipo: 'passiva', req: { mao_direita: 2 },
      desc: (n) => 'Liga as duas lâminas: a segunda arma bate junto, com ' + (30 + 10 * n) + '%. (Katares e armas de haste não entram.)' },
    mestria_katares: { classe: 'gatuno', origem: 'mercenario', nome: 'Mestria das Katares', max: 10, tipo: 'passiva', arma: K,
      desc: (n) => 'Com katares, +' + n + ' de dano por golpe. (Katar sempre dobra a chance de golpe certeiro.)' },
    oito_cortes: { classe: 'gatuno', origem: 'mercenario', nome: 'Oito Cortes', max: 10, tipo: 'ativa', arma: K, req: { mestria_katares: 4 }, energia: (n) => 16 + n, recarga: () => 3,
      desc: (n) => 'Oito cortes de katar num instante: ' + Math.round((1.6 + 0.2 * n) * 100) + '% de dano e ' + (10 + 2 * n) + '% de chance de atordoar.' },
    veu_sombra: { classe: 'gatuno', origem: 'mercenario', nome: 'Véu de Sombra', max: 10, tipo: 'alternavel', req: { sumir_areia: 2 }, energia: () => 10, recarga: () => 1,
      desc: (n) => 'Escondido e andando, a ' + Math.round((60 + 4 * n)) + '% da velocidade. Atacar desfaz. Gasta ' + (3 - 0.2 * n).toFixed(1) + ' de energia por segundo.' },
    dente_areia: { classe: 'gatuno', origem: 'mercenario', nome: 'Dente da Areia', max: 5, tipo: 'ativa', arma: K, req: { veu_sombra: 2, oito_cortes: 5 }, energia: () => 12, recarga: () => 1.5,
      desc: (n) => 'Só escondido: um corte corre pelo chão até ' + (140 + 40 * n) + ' px, com ' + (100 + 20 * n) + '% de dano, e deixa o monstro lento. Não tira Zero do esconderijo.' },
    lamina_venenosa: { classe: 'gatuno', origem: 'mercenario', nome: 'Lâmina Venenosa', max: 10, tipo: 'ativa', req: { ferrao: 1 }, energia: () => 18, recarga: () => 2,
      desc: (n) => 'Por ' + 15 * n + ' s, cada golpe tem ' + (5 + n) + '% de chance de envenenar.' },
    resposta_venenosa: { classe: 'gatuno', origem: 'mercenario', nome: 'Resposta Venenosa', max: 10, tipo: 'ativa', req: { lamina_venenosa: 3 }, energia: () => 14, recarga: () => 3,
      desc: (n) => 'Por 20 s, ao levar um golpe, 50% de chance de revidar com um golpe venenoso (até ' + Math.ceil(n / 2) + ' vezes).' },
    nevoa_toxica: { classe: 'gatuno', origem: 'mercenario', nome: 'Névoa Tóxica', max: 10, tipo: 'ativa', req: { lamina_venenosa: 5 }, energia: () => 20, recarga: () => 5,
      desc: (n) => 'Nuvem de veneno à frente por ' + (2 + 0.5 * n) + ' s: quem passa por ela fica envenenado.' },
    semente_veneno: { classe: 'gatuno', origem: 'mercenario', nome: 'Semente de Veneno', max: 10, tipo: 'ativa', req: { resposta_venenosa: 5, nevoa_toxica: 5 }, energia: () => 26, recarga: () => 6,
      desc: (n) => 'Marca um monstro com até 75% da vida; em ' + (3.5 - 0.15 * n).toFixed(1) + ' s ele explode: ' + Math.round((2.5 + 0.25 * n) * 100) + '% de dano (+10% por nível de Resposta Venenosa) nele e em volta. Sempre acerta.' },
    faca_arremessada: { classe: 'gatuno', origem: 'mercenario', nome: 'Faca Arremessada', max: 1, tipo: 'ativa', missao: 75, energia: () => 8, recarga: () => 1.2,
      desc: () => 'Atira uma faca até 300 px: 80% do dano e 30% de chance de envenenar.' },
    // ---------- Mercenário (10 anos): as técnicas do Algoz antigo ----------
    katares_avancadas: { classe: 'mercenario', origem: 'algoz', nome: 'Katares Avançadas', max: 5, tipo: 'passiva', arma: K, req: { golpe_gemeo: 5, mestria_katares: 7 },
      desc: (n) => 'Com katares, +' + (10 + 2 * n) + '% de dano.' },
    veneno_mortal: { classe: 'mercenario', origem: 'algoz', nome: 'Veneno Mortal', max: 1, tipo: 'ativa', produz: 'frasco_mortal', req: { ferrao: 10, raiz_limpa: 1, lamina_venenosa: 5 }, energia: () => 20, recarga: () => 2,
      desc: () => 'Prepara um Frasco de Veneno Mortal com uma Raiz Amarga (material).' },
    lamina_mortal: { classe: 'mercenario', origem: 'algoz', nome: 'Lâmina Mortal', max: 5, tipo: 'ativa', req: { veneno_mortal: 1 }, energia: () => 15, recarga: () => 2,
      desc: (n) => 'Gasta um Frasco de Veneno Mortal: por ' + (20 + 8 * n) + ' s, +' + (25 + 15 * n) + '% de dano e ' + ((n + 1) / 2 + 2) + '% de chance de veneno forte por golpe.' },
    corte_fantasma: { classe: 'mercenario', origem: 'algoz', nome: 'Corte Fantasma', max: 10, tipo: 'ativa', req: { golpe_gemeo: 5, veu_sombra: 3, lamina_venenosa: 6, ferrao: 5 }, energia: (n) => 18 + n, recarga: () => 2,
      desc: (n) => 'Corte à distância (até 400 px): ' + (50 + 10 * n) + '% de dano mais uma parte fixa que cresce com a INT. Sempre acerta.' },
    tempestade_laminas: { classe: 'mercenario', origem: 'algoz', nome: 'Tempestade de Lâminas', max: 10, tipo: 'ativa', req: { mao_direita: 3, mestria_katares: 5, oito_cortes: 5, corte_fantasma: 1 }, energia: (n) => 22 + n, recarga: () => 4,
      desc: (n) => 'Lâminas em volta de Zero (140 px): ' + (60 + 10 * n) + '% de dano e ' + (5 + 5 * n) + '% de chance de cegar, atordoar ou fazer sangrar.' },
    // ---------- título Sicário (vencer Kael no Coliseu): as técnicas do Sicário antigo ----------
    venenos_lamina: { classe: 'mercenario', titulo: 'sicario', origem: 'sicario', nome: 'Venenos de Lâmina', max: 5, tipo: 'ativa', energia: () => 15, recarga: () => 1,
      desc: (n) => 'Troca o veneno da lâmina (lento, cego, sangra) e o liga por ' + (20 + 8 * n) + ' s: ' + (10 + 4 * n) + '% por golpe.' },
    passo_fantasma: { classe: 'mercenario', titulo: 'sicario', origem: 'sicario', nome: 'Passo Fantasma', max: 5, tipo: 'ativa', energia: () => 25, recarga: () => 15,
      desc: (n) => 'Por 6 s, +' + (20 + 5 * n) + '% de esquiva.' },
    cruz_rubra: { classe: 'mercenario', titulo: 'sicario', origem: 'sicario', nome: 'Cruz Rubra', max: 1, tipo: 'ativa', missao: 159, energia: () => 40, recarga: () => 8,
      desc: () => 'A técnica da cerimônia: um corte em cruz à frente (160 px) com 400% de dano. Com a Katana Rubi, 500%.' },
  });
  V.ITEMS.frasco_mortal = { name: 'Frasco de Veneno Mortal', type: 'consumivel', valor: 0, desc: 'Preparado pelo Mercenário (técnica do antigo Algoz). A Lâmina Mortal consome um.' };

  // monstros que farejam Zero escondido (além de chefes e subchefes)
  for (const k of Object.keys(V.ENEMIES || {})) if (/lobo|wolf|fera/.test(k) || /farej/i.test(V.ENEMIES[k].name || '')) V.ENEMIES[k].farejador = true;
})(window.V);
