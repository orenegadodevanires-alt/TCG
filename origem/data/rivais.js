window.V = window.V || {};
// Técnicas novas dos rivais do Coliseu, cada um com a classe do Ragnarok mais próxima
// (docs/PROPOSTA_RAGNAROK.md, parte B). Mecânica inspirada; nomes do cânone quando existem (Forja Rápida,
// Punho da Ordem), senão nossos. As regras especiais (desarmar, plágio...) ficam em src/rivais.js.
(function (V) {
  'use strict';
  const TI = V.FX_TINTA || {};
  Object.assign(V.ESPECIAIS, {
    // ---- Elysia Onsep (Sábio): chão de runas e apagar encantamento ----
    terreno_runico: {
      nome: 'Terreno Rúnico', dono: 'elysia_onsep', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.7, exec: 0.5, rec: 0.6, vuln: 0.8, alcance: [0, 520], recarga: 10, peso: 2,
      carga: { sprite: 'icones_runas', onde: 'mao', esc: 0.8, filtro: TI.verde },
      som: { prep: 'esp_brilho', exec: 'esp_terra' },
      acoes: [{ em: 0.5, faz: 'zona', alvos: 'zero', aviso: 0.8, dur: 4.0, tick: 0.6, dano: 4, lento: 0.45, sprite: 'runas_trilha', esc: 1.3, filtro: TI.verde, forma: { w: 200, h: 44 }, cor: '120,230,140' }],
    },
    apagar_runa: {
      nome: 'Apagar Runa', dono: 'elysia_onsep', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.6, exec: 0.3, rec: 0.6, vuln: 0.6, alcance: [0, 560], recarga: 14, peso: 1,
      carga: { sprite: 'raio_arco', onde: 'mao', esc: 0.9, filtro: TI.verde },
      som: { prep: 'esp_brilho' },
      acoes: [{ em: 0.6, faz: 'efeito', id: 'apagar_runa' }],
    },
    // ---- Liam Vanires (Templário/Paladino): cruz sagrada que fere a ele também; guarda contra distância ----
    cruz_de_prata: {
      nome: 'Cruz de Prata', dono: 'liam_vanires', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.9, exec: 0.4, rec: 0.9, vuln: 1.4, alcance: [0, 260], recarga: 10, peso: 2,
      carga: { sprite: 'raio_esfera', onde: 'mao', esc: 1.2, filtro: 'saturate(0) brightness(1.6)' },
      som: { prep: 'esp_carga', exec: 'esp_brilho' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'volta', dist: 100, aviso: 0.9, ativo: 0.25, sprite: 'raio_impacto', filtro: 'saturate(0) brightness(1.6)', esc: 1.5, cor: '235,235,245', dano: 20, knock: 300 },
        { em: 0.9, faz: 'efeito', id: 'fere_a_si', pct: 0.05 },
      ],
    },
    guarda_de_prata: {
      nome: 'Guarda de Prata', dono: 'liam_vanires', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.3, exec: 0.3, rec: 0.3, alcance: [200, 700], recarga: 16, peso: 1,
      som: { prep: 'esp_brilho' },
      acoes: [{ em: 0.3, faz: 'efeito', id: 'guarda_distancia', dur: 6 }],
    },
    // ---- Gareth Aron (Ferreiro): Forja Rápida (cânone) e Golpe de Moeda ----
    forja_rapida: {
      nome: 'Forja Rápida', dono: 'gareth_aron', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.5, exec: 0.3, rec: 0.3, alcance: [0, 700], recarga: 18, peso: 1,
      carga: { sprite: 'raio_orbe', onde: 'mao', esc: 1.0, filtro: TI.amarelo },
      som: { prep: 'esp_carga' },
      acoes: [{ em: 0.5, faz: 'efeito', id: 'ritmo', dur: 7, mul: 1.35, texto: 'Forja Rápida: Gareth acelera o braço.' }],
    },
    golpe_de_moeda: {
      nome: 'Golpe de Moeda', dono: 'gareth_aron', copiavel: true, janela: [0.1, 0.9], custo: 26,
      prep: 0.75, exec: 0.3, rec: 0.9, vuln: 1.1, alcance: [0, 200], recarga: 9, peso: 2,
      carga: { sprite: 'raio_orbe', onde: 'mao', esc: 1.3, filtro: 'sepia(1) saturate(3) brightness(1.3)' },
      som: { prep: 'esp_carga', exec: 'esp_raio' },
      acoes: [{ em: 0.0, faz: 'area', alvos: 'frente', dist: 80, aviso: 0.75, ativo: 0.2, sprite: 'explosao_terra', filtro: 'sepia(1) saturate(3)', esc: 1.2, cor: '240,200,70', dano: 28, knock: 360 },
        { em: 0.75, faz: 'efeito', id: 'moedas' }],
    },
    // ---- Isis Boamek (Desordeiro): desarmar e plágio ----
    desarmar: {
      nome: 'Desarmar', dono: 'isis_boamek', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.55, exec: 0.25, rec: 0.6, vuln: 0.8, alcance: [0, 170], recarga: 12, peso: 2,
      carga: { sprite: 'punhal_sombra', onde: 'mao', esc: 1.0, filtro: TI.vinho },
      som: { prep: 'esp_lamina', exec: 'swing' },
      acoes: [{ em: 0.55, faz: 'golpe', w: 96, h: 80, ativo: 0.16, dano: 6, knock: 120, sprite: 'sombra_estocada', esc: 1.1, cor: '170,20,60' },
        { em: 0.6, faz: 'efeito', id: 'desarmar', dist: 130, dur: 5 }],
    },
    plagio: {
      nome: 'Plágio', dono: 'isis_boamek', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.5, exec: 0.2, rec: 0.4, alcance: [0, 600], recarga: 12, peso: 2,
      carga: { sprite: 'void_estrela', onde: 'mao', esc: 0.9, filtro: TI.vinho },
      som: { prep: 'esp_brilho' },
      acoes: [{ em: 0.5, faz: 'efeito', id: 'plagio' }],
    },
    // técnicas "copiadas" pela Isis (o Plágio escolhe uma conforme a última técnica de Zero)
    plagio_distancia: { nome: 'Plágio: corte à distância', dono: 'isis_boamek', copiavel: false, janela: [0, 0], custo: 0, prep: 0.2, exec: 0.3, rec: 0.6, vuln: 0.8, alcance: [0, 700], recarga: 0, peso: 0,
      acoes: [{ em: 0.2, faz: 'proj', sprite: 'sombra_rastro', filtro: TI.vinho, esc: 1.4, vel: 600, alcance: 640, dano: 14, raio: 14, cor: '170,20,60', impacto: 'void_faisca_b' }] },
    plagio_area: { nome: 'Plágio: lâminas em volta', dono: 'isis_boamek', copiavel: false, janela: [0, 0], custo: 0, prep: 0.2, exec: 0.3, rec: 0.6, vuln: 0.8, alcance: [0, 300], recarga: 0, peso: 0,
      acoes: [{ em: 0.0, faz: 'area', alvos: 'volta', dist: 90, aviso: 0.6, ativo: 0.2, sprite: 'punhal_sombra_diag', esc: 1.2, cor: '170,20,60', dano: 14, knock: 220 }] },
    plagio_golpe: { nome: 'Plágio: investida', dono: 'isis_boamek', copiavel: false, janela: [0, 0], custo: 0, prep: 0.3, exec: 0.25, rec: 0.6, vuln: 0.8, alcance: [0, 500], recarga: 0, peso: 0,
      acoes: [{ em: 0.3, faz: 'investida', vel: 820, dur: 0.25, w: 70, h: 80, dano: 14, knock: 260, rastro: 'sombra_estocada', esc: 1.3, cor: '170,20,60' }] },
    // ---- Draven Boamek (Monge): Punho da Ordem (cânone) e combo de punhos ----
    punho_da_ordem: {
      nome: 'Punho da Ordem', dono: 'draven_boamek', copiavel: true, janela: [0.4, 1.4], custo: 40,
      prep: 1.4, exec: 0.3, rec: 1.2, vuln: 2.0, alcance: [60, 420], recarga: 16, peso: 2,
      carga: { sprite: 'raio_esfera', onde: 'mao', esc: 1.4, filtro: 'sepia(1) saturate(2.5) brightness(1.2)' },   // (aura_corpo é reservada ao Frenesi de Zero)
      som: { prep: 'esp_carga', exec: 'esp_terra' },
      acoes: [{ em: 1.4, faz: 'investida', vel: 980, dur: 0.3, w: 90, h: 100, dano: 38, knock: 460, rastro: 'raio_corrente', filtro: 'sepia(1) saturate(2.5)', cor: '240,200,90' }],
    },
    tres_punhos: {
      nome: 'Três Punhos', dono: 'draven_boamek', copiavel: true, janela: [0, 0.8], custo: 20,
      prep: 0.4, exec: 0.8, rec: 0.6, vuln: 0.7, alcance: [0, 150], recarga: 7, peso: 2,
      som: { prep: 'esp_lamina', exec: 'punch' },
      acoes: [
        { em: 0.4, faz: 'golpe', w: 80, h: 80, ativo: 0.12, dano: 9, knock: 80, sprite: 'raio_impacto', esc: 0.7, filtro: 'sepia(1)' },
        { em: 0.65, faz: 'golpe', w: 80, h: 80, ativo: 0.12, dano: 9, knock: 80, sprite: 'raio_impacto', esc: 0.7, filtro: 'sepia(1)' },
        { em: 0.95, faz: 'golpe', w: 90, h: 90, ativo: 0.14, dano: 14, knock: 300, sprite: 'raio_impacto', esc: 1.0, filtro: 'sepia(1)' },
      ],
    },
    // ---- Kael Koani (Algoz): Lâmina Negra (como a Lâmina Mortal do Algoz) ----
    lamina_negra: {
      nome: 'Lâmina Negra', dono: 'kael_koani', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.6, exec: 0.3, rec: 0.4, alcance: [0, 700], recarga: 20, peso: 1,
      carga: { sprite: 'sombra_chama', onde: 'mao', esc: 1.2 },
      som: { prep: 'esp_sombra' },
      acoes: [{ em: 0.6, faz: 'efeito', id: 'furia', dur: 8, mul: 1.4, texto: 'A lâmina de Kael escurece. Cada golpe pesa mais.' }],
    },
  });
  // entram nas fases dos rivais: os mais fortes só na segunda metade da luta
  const poe = (kind, fase, ids) => { const D = V.ESPECIAIS_DE && V.ESPECIAIS_DE[kind]; if (!D || !D.fases[fase]) return; for (const id of ids) if (!D.fases[fase].esp.includes(id)) D.fases[fase].esp.push(id); };
  poe('elysia_onsep', 1, ['terreno_runico', 'apagar_runa']);
  poe('liam_vanires', 0, ['guarda_de_prata']); poe('liam_vanires', 1, ['cruz_de_prata', 'guarda_de_prata']);
  poe('gareth_aron', 0, ['golpe_de_moeda']); poe('gareth_aron', 1, ['golpe_de_moeda', 'forja_rapida']);
  poe('isis_boamek', 0, ['desarmar', 'plagio']); poe('isis_boamek', 1, ['desarmar', 'plagio']);
  poe('draven_boamek', 0, ['tres_punhos']); poe('draven_boamek', 1, ['tres_punhos', 'punho_da_ordem']);
  poe('kael_koani', 1, ['lamina_negra']);
  if (V.ENEMIES && V.ENEMIES.kael_koani) V.ENEMIES.kael_koani.farejador = true;    // Kael vê Zero escondido
})(window.V);
