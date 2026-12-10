window.V = window.V || {};
// Ataques especiais de monstros, chefes e duelistas do Coliseu (SUPERPROMPT 08).
// O motor está em src/especiais.js. Aqui ficam só os dados: cada especial é uma linha do tempo de ações
// (`acoes`, com `em` em segundos desde o início do especial) e os tempos de preparo, execução e recuperação.
//
// Campos do contrato (usados também pelo Mimetismo de Zero):
//   nome, dono (kind ou lista), copiavel, janela [t0, t1] (s desde o início em que Zero pode copiar),
//   custo (energia por segundo quando Zero usa).
// Campos do motor:
//   prep  : preparo legível (aura, aviso "!", carga na mão, marcas no chão); o golpe nunca sai antes disso
//   exec  : tempo de execução (pose de golpe)          rec : recuperação (parado, sem atacar)
//   vuln  : janela de vulnerabilidade depois do especial (dano x1,5 e atordoável; estrelas sobre a cabeça)
//   alcance [min, max] em px (a IA só escolhe dentro dele) ; recarga (s) ; peso (chance relativa)
//   armadura: true = um golpe no preparo não interrompe (chefes e duelistas já têm por padrão)
//   acoes : [{ em, faz: 'proj'|'onda'|'area'|'zona'|'golpe'|'investida'|'salto'|'postura'|'some'|'aparece'|'fx', ... }]
//   carga : efeito desenhado no preparo { sprite, onde: 'mao'|'pe'|'frente', esc, filtro }
// Sprites: nomes de assets/fx (V.FXATLAS, docs/CATALOGO_EFEITOS.md). A forma de dano, quando não vem
// explícita, é a do catálogo (`dano` do atlas) vezes `esc`: a área desenhada e a área que fere são a mesma.
//
// Cânone: nomes e técnicas dos duelistas seguem docs/CANONE_EXPANSAO.md §6.5. O que não tem fonte está
// marcado como DECISÃO DE PRODUÇÃO no comentário da linha.

// Filtros de cor (o cache de src/filtro.js guarda a cópia tingida; não custa por quadro)
V.FX_TINTA = {
  verde: 'hue-rotate(-75deg) saturate(1.3)',            // runas de Elysia (gelo/arcano -> verde)
  verde_acido: 'hue-rotate(95deg) saturate(1.4)',       // fogo -> ácido esverdeado
  amarelo: 'hue-rotate(175deg) saturate(2) brightness(1.35)',   // raio azul -> amarelo de Gareth
  vinho: 'hue-rotate(-45deg) saturate(1.8) brightness(1.1)',      // sombra roxa -> vinho/veneno de Isis
  prata: 'saturate(0.15) brightness(1.9)',              // luz de prata de Liam (Código de Prata)
  roxo: 'hue-rotate(40deg) saturate(1.3)',              // raio azul -> trevas roxas de Kael
};

(function () {
  const TI = V.FX_TINTA;
  V.ESPECIAIS = {
    // ======================= COLISEU (prioridade) =======================
    // ---- Elysia Onsep: runas Onsep, terra e ar (aura verde). Os nomes dos golpes são DECISÃO DE PRODUÇÃO;
    // âncoras canônicas: "Runas do Sopro Divino" e as runas de proteção/força dos Onsep (DOS p.13, p.28).
    estacas_runicas: {
      nome: 'Estacas Rúnicas', dono: 'elysia_onsep', copiavel: true, janela: [0.15, 1.15], custo: 20,
      prep: 0.5, exec: 1.2, rec: 0.6, vuln: 0.5, alcance: [180, 560], recarga: 6, peso: 3,   // conjuradora: só conjura de longe; de perto ela recua (kite), como antes
      carga: { sprite: 'icones_runas', quadro: 10, onde: 'mao', esc: 1.2, filtro: TI.verde },
      som: { prep: 'esp_brilho', exec: 'esp_terra' },
      acoes: [{ em: 0.25, faz: 'area', alvos: 'zero', segue: 0.45, aviso: 0.9, sprite: 'terra_estacas', esc: 1.05, marca: 'runas', cor: '80,220,100', dano: 14, knock: 180, up: -380, som: 'esp_terra' }],
    },
    sopro_runico: {     // rajada de ar: pouco dano, empurra longe (DECISÃO DE PRODUÇÃO: "ar" da lista do autor)
      nome: 'Sopro Rúnico', dono: 'elysia_onsep', copiavel: true, janela: [0, 0.55], custo: 16,
      prep: 0.55, exec: 0.3, rec: 0.5, alcance: [160, 520], recarga: 7, peso: 2,
      carga: { sprite: 'gelo_floco', onde: 'mao', esc: 1, filtro: TI.verde, gira: 3 },
      som: { prep: 'esp_carga', exec: 'esp_vento' },
      acoes: [{ em: 0.55, faz: 'proj', sprite: 'gelo_sopro', filtro: TI.verde, esc: 1.1, vel: 430, alcance: 620, dano: 7, knock: 520, up: -240, raio: 20, impacto: 'gelo_floco', cor: '80,220,100' }],
    },

    // ---- Liam Vanires: tanque de espada de duas mãos, terra (aura areia). Código de Prata, Seção V
    // ("golpe só é justo se não falhar") é cânone (HQ2 Fase 4): postura que pune o erro do jogador.
    codigo_de_prata: {
      nome: 'Código de Prata', dono: 'liam_vanires', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.35, exec: 1.6, rec: 0.3, vuln: 0.9, alcance: [0, 260], recarga: 9, peso: 2,
      som: { prep: 'esp_brilho' },
      acoes: [{ em: 0.35, faz: 'postura', dur: 1.6, frente: true, reduz: 0.1, anel: 'raio_arco', filtro: TI.prata, cor: '230,230,240',
        contra: { dano: 17, w: 110, h: 100, knock: 320, som: 'esp_lamina' } }],
    },
    fenda_de_terra: {   // golpe descendente com as duas mãos; a lâmina fica presa na areia (janela de contra-ataque)
      nome: 'Fenda de Terra', dono: 'liam_vanires', copiavel: true, janela: [0.2, 1.0], custo: 22,
      prep: 0.85, exec: 0.35, rec: 1.0, vuln: 1.3, alcance: [0, 480], recarga: 7, peso: 3,
      som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'frente', dist: 70, aviso: 0.85, ativo: 0.18, sprite: 'terra_rachadura', esc: 1.6, cor: '220,190,130', dano: 18, knock: 300 },
        { em: 0.85, faz: 'onda', sprite: 'terra_onda', esc: 1.0, vel: 300, alcance: 560, dano: 11, cor: '220,190,130' },
      ],
    },
    linha_de_terra: {   // fase 2: estacas em fila até Zero
      nome: 'Linha de Terra', dono: 'liam_vanires', copiavel: true, janela: [0.1, 0.9], custo: 24,
      prep: 0.6, exec: 1.2, rec: 0.7, vuln: 0.8, alcance: [120, 560], recarga: 9, peso: 2,
      som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [{ em: 0.4, faz: 'area', alvos: 'linha', n: 4, passo: 85, inicio: 80, cascata: 0.16, aviso: 0.7, sprite: 'terra_estacas', esc: 1.0, cor: '220,190,130', dano: 14, up: -360, som: 'esp_terra' }],
    },

    // ---- Gareth Aron: machado colossal, raio (aura amarela). "Mecânica Cinética: Núcleo de Propulsão" é
    // cânone (DOS p.178): a investida vira propulsão com faíscas. O elemento raio é da lista do autor.
    nucleo_de_propulsao: {
      nome: 'Núcleo de Propulsão', dono: 'gareth_aron', copiavel: true, janela: [0, 0.75], custo: 25,
      prep: 0.6, exec: 0.34, rec: 0.75, vuln: 0.9, alcance: [140, 460], recarga: 7, peso: 3,
      carga: { sprite: 'raio_orbe', onde: 'pe', esc: 1.3, filtro: TI.amarelo },
      som: { prep: 'esp_carga', exec: 'esp_lamina' },
      acoes: [{ em: 0.6, faz: 'investida', vel: 760, dur: 0.34, w: 74, h: 92, dano: 18, knock: 300, rastro: 'raio_corrente', filtro: TI.amarelo, cor: '255,230,70' }],
    },
    machado_trovejante: {   // machado no chão: raio cai na frente; na fase 2, dos dois lados (DECISÃO DE PRODUÇÃO)
      nome: 'Machado Trovejante', dono: 'gareth_aron', copiavel: true, janela: [0.1, 1.0], custo: 24,
      prep: 0.8, exec: 0.35, rec: 0.9, vuln: 1.2, alcance: [0, 300], recarga: 7.5, peso: 3,
      carga: { sprite: 'raio_orbe', onde: 'mao', esc: 1.1, filtro: TI.amarelo },
      som: { prep: 'esp_carga', exec: 'esp_raio' },
      acoes: [{ em: 0.0, faz: 'area', alvos: 'frente', dist: 90, aviso: 0.8, ativo: 0.2, sprite: 'raio_impacto', filtro: TI.amarelo, esc: 1.4, cor: '255,230,70', dano: 16, knock: 260, atordoa: true }],
    },
    trovao_duplo: {         // fase 2: frente e costas ao mesmo tempo
      nome: 'Trovão Duplo', dono: 'gareth_aron', copiavel: true, janela: [0.1, 1.0], custo: 26,
      prep: 0.8, exec: 0.35, rec: 0.9, vuln: 1.2, alcance: [0, 320], recarga: 8, peso: 2,
      carga: { sprite: 'raio_orbe', onde: 'mao', esc: 1.3, filtro: TI.amarelo },
      som: { prep: 'esp_carga', exec: 'esp_raio' },
      acoes: [{ em: 0.0, faz: 'area', alvos: 'volta', dist: 95, aviso: 0.8, ativo: 0.2, sprite: 'raio_impacto', filtro: TI.amarelo, esc: 1.4, cor: '255,230,70', dano: 16, knock: 260, atordoa: true }],
    },
    propulsao_e_trovao: { nome: 'Propulsão e Trovão', dono: 'gareth_aron', copiavel: false, janela: [0, 0], custo: 0, tipo: 'combo', seq: ['nucleo_de_propulsao', 'machado_trovejante'], pausa: 0.35, alcance: [160, 440], recarga: 11, peso: 2 },

    // ---- Isis Boamek: adagas envenenadas e ilusão (aura vinho). "Cúpula da Herança: Escudo de Três
    // Correntes" é cânone (HQ2 Fase 5); as três camadas acompanham as três fases de arma já existentes.
    adagas_envenenadas: {
      nome: 'Adagas Envenenadas', dono: 'isis_boamek', copiavel: true, janela: [0, 0.6], custo: 18,
      prep: 0.5, exec: 0.3, rec: 0.5, alcance: [110, 520], recarga: 6, peso: 3,
      som: { prep: 'esp_lamina', exec: 'swing' },
      acoes: [{ em: 0.5, faz: 'proj', n: 3, angulos: [-0.16, 0, 0.16], sprite: 'punhal_sombra', filtro: TI.vinho, esc: 1.3, vel: 520, alcance: 600, dano: 7, raio: 10, veneno: 3, cor: '170,20,60', impacto: 'void_faisca_b' }],
    },
    cupula_da_heranca: {
      nome: 'Cúpula da Herança', dono: 'isis_boamek', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.3, exec: 1.4, rec: 0.3, vuln: 0.8, alcance: [0, 220], recarga: 10, peso: 1,
      som: { prep: 'esp_brilho' },
      acoes: [{ em: 0.3, faz: 'postura', dur: 1.4, frente: false, reduz: 0, camadas: true, anel: 'raio_arco', filtro: TI.vinho, cor: '170,20,60' }],
    },

    // ---- Draven Boamek: adagas, furtivo, sombra (lista do autor; ver divergência em CANONE §2). Golpes
    // de produção, conciliados com "adagas de Ferro Vivo" (DOS p.193). DECISÃO DE PRODUÇÃO.
    estocada_sombria: {
      nome: 'Estocada Sombria', dono: 'draven_boamek', copiavel: true, janela: [0, 0.5], custo: 20,
      prep: 0.45, exec: 0.22, rec: 0.55, vuln: 0.6, alcance: [110, 380], recarga: 5, peso: 3,
      carga: { sprite: 'sombra_fagulha', onde: 'pe', esc: 1.3 },
      som: { prep: 'esp_sombra', exec: 'esp_lamina' },
      acoes: [{ em: 0.45, faz: 'investida', vel: 900, dur: 0.22, w: 70, h: 80, dano: 15, knock: 280, rastro: 'sombra_estocada', esc: 1.6, cor: '90,50,140' }],
    },
    chuva_de_punhais: {
      nome: 'Chuva de Punhais', dono: 'draven_boamek', copiavel: true, janela: [0.1, 1.0], custo: 24,
      prep: 0.5, exec: 1.2, rec: 0.6, vuln: 0.8, alcance: [100, 560], recarga: 8, peso: 2,
      som: { prep: 'esp_sombra', exec: 'swing' },
      acoes: [{ em: 0.3, faz: 'area', alvos: 'chuva', n: 4, passo: 78, cascata: 0.12, aviso: 0.8, ativo: 0.14, sprite: 'punhal_sombra_diag', cai: true, forma: { w: 34, h: 90 }, cor: '90,50,140', dano: 10, knock: 160 }],
    },
    bomba_de_fumaca: {
      nome: 'Bomba de Fumaça', dono: 'draven_boamek', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.3, exec: 1.05, rec: 0.5, vuln: 0.5, alcance: [60, 520], recarga: 9, peso: 2, armadura: true,
      som: { prep: 'esp_sombra' },
      acoes: [
        { em: 0.3, faz: 'some', sprite: 'nuvem_negra' },
        { em: 0.6, faz: 'fx', onde: 'atras', dist: 70, sprite: 'nuvem_negra', dur: 0.6 },
        { em: 0.95, faz: 'aparece', onde: 'atras', dist: 70 },
        { em: 1.1, faz: 'golpe', w: 84, h: 84, ativo: 0.16, dano: 14, knock: 260, sprite: 'sombra_estocada', esc: 1.4, cor: '90,50,140' },
      ],
    },
    fumaca_e_estocada: { nome: 'Sombra Dupla', dono: 'draven_boamek', copiavel: false, janela: [0, 0], custo: 0, tipo: 'combo', seq: ['bomba_de_fumaca', 'estocada_sombria'], pausa: 0.3, alcance: [110, 500], recarga: 12, peso: 2 },

    // ---- Kael Koani: katana longa, trevas (roxa com fumaça negra). Técnicas canônicas com idade compatível
    // (CANONE §6.5 ✅): Issen Kurayami, Kuroi Kekkai e Pântano dos Mortos (que Zero copia e vira contra ele).
    issen_kurayami: {
      nome: 'Issen Kurayami', dono: 'kael_koani', copiavel: true, janela: [0, 0.65], custo: 22,
      prep: 0.6, exec: 0.3, rec: 0.55, alcance: [150, 640], recarga: 7, peso: 3,
      carga: { sprite: 'sombra_chama_grande', onde: 'mao', esc: 1.2 },
      som: { prep: 'esp_sombra', exec: 'esp_lamina' },
      acoes: [{ em: 0.6, faz: 'proj', sprite: 'sombra_rastro', esc: 1.7, vel: 640, alcance: 700, dano: 18, raio: 16, cor: '150,70,220', impacto: 'void_faisca_a' }],
    },
    kuroi_kekkai: {
      nome: 'Kuroi Kekkai', dono: 'kael_koani', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.25, exec: 2.0, rec: 0.4, vuln: 1.3, alcance: [0, 180], recarga: 18, peso: 1,   // a barreira dura os 2 s do cânone, mas é rara e abre a guarda depois (com o aparo, deixava Kael intocável)
      som: { prep: 'esp_sombra' },
      acoes: [{ em: 0.25, faz: 'postura', dur: 2.0, frente: false, reduz: 0, anel: 'raio_arco', filtro: TI.roxo, cor: '150,70,220' }],
    },
    pantano_dos_mortos: {
      nome: 'Pântano dos Mortos', dono: 'kael_koani', copiavel: true, janela: [0.1, 1.3], custo: 30,
      prep: 0.6, exec: 0.9, rec: 0.6, vuln: 0.9, alcance: [80, 560], recarga: 11, peso: 2,
      carga: { sprite: 'buraco_negro_abre', onde: 'mao', esc: 0.6 },
      som: { prep: 'esp_sombra', exec: 'esp_sombra' },
      acoes: [{ em: 0.4, faz: 'zona', alvos: 'zero', segue: 0.3, aviso: 0.8, dur: 4.0, tick: 0.6, dano: 6, lento: 0.5, sprite: 'sombra_chamas_chao', esc: 1.45, extra: 'sombra_tentaculos', forma: { w: 210, h: 50 }, cor: '150,70,220' }],
    },

    // ---- Blade Fozag (C13, Prova da Lâmina): "Brincadeira Mortal" é cânone (DOS p.59–60): simula um erro
    // e ataca com a adaga oculta. O tropeço é o aviso; o brilho da adaga marca o instante do bote.
    brincadeira_mortal: {
      nome: 'Brincadeira Mortal', dono: 'blade_fozag', copiavel: true, janela: [0, 0.75], custo: 16,
      prep: 0.7, exec: 0.18, rec: 0.6, vuln: 0.3, alcance: [60, 260], recarga: 7, peso: 2, finge: true,
      som: { prep: 'esp_lamina', exec: 'esp_lamina' },
      acoes: [
        { em: 0.45, faz: 'fx', onde: 'mao', sprite: 'void_estrela', dur: 0.25, esc: 0.6 },
        { em: 0.7, faz: 'investida', vel: 700, dur: 0.18, w: 64, h: 70, dano: 13, knock: 220, rastro: 'punhal_sombra', esc: 1.4, cor: '160,170,200' },
      ],
    },

    // ---- Rasteira de Arena (Valfendra, missão N74): técnica que Zero copia no treino.
    rasteira_arena: {
      nome: 'Rasteira de Arena', dono: 'treinador_valfendra', copiavel: false, janela: [0, 0.5], custo: 18,
      prep: 0.3, exec: 0.24, rec: 0.35, alcance: [30, 200], recarga: 5, peso: 1,
      som: { exec: 'kick' },
      acoes: [{ em: 0.3, faz: 'investida', vel: 520, dur: 0.24, w: 66, h: 42, baixo: true, dano: 10, knock: 140, up: -420, derruba: true, cor: '220,200,160', anim: 'kick' }],
    },

    // ======================= CHEFES =======================
    // ---- Colosso Infernal, "O Alfa" (C07): força bruta, terra. Pisão, investida, rochedos.
    pisao_alfa: {
      nome: 'Pisão do Alfa', dono: 'colosso', copiavel: true, janela: [0.2, 1.1], custo: 26,
      prep: 0.95, exec: 0.4, rec: 1.2, vuln: 1.5, alcance: [0, 380], recarga: 7, peso: 3,
      som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'volta', dist: 115, aviso: 0.95, ativo: 0.2, sprite: 'terra_rachadura', esc: 2.4, cor: '220,170,110', dano: 20, knock: 320, up: -320, tremor: 0.7 },
        { em: 0.95, faz: 'onda', ambos: true, sprite: 'terra_onda', esc: 1.15, vel: 330, alcance: 640, dano: 12, cor: '220,170,110' },
      ],
    },
    investida_alfa: {
      nome: 'Investida do Alfa', dono: 'colosso', copiavel: true, janela: [0, 1.0], custo: 28,
      prep: 1.0, exec: 0.9, rec: 0.9, vuln: 0.9, vulnParede: 1.9, alcance: [260, 900], recarga: 8, peso: 2,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 1.0, faz: 'investida', vel: 540, dur: 0.9, w: 170, h: 220, dano: 24, knock: 420, cor: '220,170,110', poeira: true }],
    },
    rochedos_alfa: {
      nome: 'Rochedos', dono: 'colosso', copiavel: true, janela: [0.2, 1.2], custo: 30,
      prep: 0.7, exec: 1.4, rec: 0.8, vuln: 0.8, alcance: [160, 760], recarga: 9, peso: 2,
      som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [{ em: 0.45, faz: 'area', alvos: 'linha', n: 5, passo: 110, inicio: 130, cascata: 0.16, aviso: 0.75, sprite: 'terra_rochedos', esc: 1.0, cor: '220,170,110', dano: 18, up: -380, som: 'esp_terra' }],
    },
    furia_alfa: { nome: 'Fúria do Alfa', dono: 'colosso', copiavel: false, janela: [0, 0], custo: 0, tipo: 'combo', seq: ['pisao_alfa', 'rochedos_alfa'], pausa: 0.4, alcance: [0, 600], recarga: 13, peso: 2 },

    // ---- O Coletivo (C08): massa de carne do laboratório. Membros que rompem o chão e chicoteiam.
    // DECISÃO DE PRODUÇÃO: os tentáculos escuros da folha E fazem as vezes dos membros da massa.
    tentaculos_coletivo: {
      nome: 'Tentáculos', dono: 'coletivo', copiavel: true, janela: [0.1, 1.1], custo: 22,
      prep: 0.5, exec: 1.3, rec: 0.7, vuln: 0.8, alcance: [80, 640], recarga: 6.5, peso: 3,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.3, faz: 'area', alvos: 'zero', segue: 0.5, aviso: 1.0, ativo: 0.25, sprite: 'sombra_tentaculos', esc: 1.35, cor: '150,60,80', dano: 16, knock: 200, up: -420 }],
    },
    chicote_coletivo: {   // varre rente ao chão: pular escapa
      nome: 'Chicote', dono: 'coletivo', copiavel: true, janela: [0, 0.8], custo: 20,
      prep: 0.75, exec: 0.4, rec: 0.9, vuln: 1.1, alcance: [0, 300], recarga: 6, peso: 2,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.75, faz: 'golpe', w: 220, h: 56, baixo: true, ativo: 0.22, dano: 18, knock: 300, sprite: 'sombra_tentaculo_chicote', esc: 2.6, origem: true, cor: '150,60,80' }],
    },
    ninho_de_tentaculos: {
      nome: 'Ninho de Tentáculos', dono: 'coletivo', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.6, exec: 1.6, rec: 0.8, vuln: 1.0, alcance: [80, 700], recarga: 10, peso: 2,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.4, faz: 'area', alvos: 'chuva', n: 3, passo: 125, cascata: 0.2, aviso: 1.0, ativo: 0.25, sprite: 'sombra_tentaculos', esc: 1.35, cor: '150,60,80', dano: 15, up: -420 }],
    },

    // ---- Casca Roxa, Guardião das Ruínas (C09): essência roxa ligada ao símbolo Minaga. Energia void.
    orbe_roxo: {
      nome: 'Orbe Roxo', dono: 'casca_roxa', copiavel: true, janela: [0.1, 0.85], custo: 24,
      prep: 0.75, exec: 0.3, rec: 0.7, alcance: [160, 680], recarga: 6, peso: 3,
      carga: { sprite: 'void_orbe_carga', onde: 'mao', esc: 1.3 },
      som: { prep: 'esp_carga', exec: 'esp_sombra' },
      acoes: [{ em: 0.75, faz: 'proj', sprite: 'void_cometa_grande', esc: 1.3, vel: 360, alcance: 720, dano: 16, raio: 17, cor: '150,70,220',
        explode: { sprite: 'void_explosao', esc: 1.6, dano: 10, knock: 220 } }],
    },
    espinhos_roxos: {
      nome: 'Espinhos Roxos', dono: 'casca_roxa', copiavel: true, janela: [0.1, 1.0], custo: 26,
      prep: 0.6, exec: 1.1, rec: 0.8, vuln: 1.0, alcance: [120, 620], recarga: 7, peso: 3,
      som: { prep: 'growl', exec: 'esp_sombra' },
      acoes: [{ em: 0.35, faz: 'area', alvos: 'linha', n: 4, passo: 100, inicio: 110, cascata: 0.15, aviso: 0.7, sprite: 'sombra_espinhos', esc: 1.0, cor: '150,70,220', dano: 17, up: -380 }],
    },
    estouro_roxo: {
      nome: 'Estouro Roxo', dono: 'casca_roxa', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.7, exec: 1.3, rec: 0.8, vuln: 1.0, alcance: [100, 700], recarga: 10, peso: 2,
      som: { prep: 'esp_carga', exec: 'esp_explosao' },
      acoes: [{ em: 0.4, faz: 'area', alvos: 'chuva', n: 3, passo: 120, cascata: 0.18, aviso: 0.9, sprite: 'void_explosao', esc: 1.9, cor: '150,70,220', dano: 14, knock: 240 }],
    },

    // ---- A Coisa na Água / Leviatã (C06): predador da cisterna. Só força física (não há efeito de água nas folhas).
    bote_leviata: {
      nome: 'Bote', dono: 'leviata', copiavel: true, janela: [0, 0.95], custo: 24,
      prep: 0.9, exec: 0.45, rec: 0.9, vuln: 1.2, alcance: [200, 640], recarga: 7, peso: 3,
      carga: { sprite: 'raio_orbe', onde: 'frente', esc: 1.4, filtro: 'hue-rotate(-140deg) saturate(1.5) brightness(1.4)' },   // a isca luminosa acende
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.9, faz: 'investida', vel: 620, dur: 0.45, w: 190, h: 130, dano: 22, knock: 380, respingo: true, cor: '120,170,190' }],
    },
    cauda_leviata: {
      nome: 'Rabada', dono: 'leviata', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.85, exec: 0.35, rec: 0.9, vuln: 1.0, alcance: [0, 300], recarga: 7, peso: 2,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.0, faz: 'area', alvos: 'volta', dist: 135, aviso: 0.85, ativo: 0.2, respingo: true, forma: { w: 170, h: 74 }, cor: '120,170,190', dano: 16, knock: 340 }],
    },

    // ---- Fera Marcada (C13): fera das dunas marcada para a caçada. Salto e investida.
    salto_fera: {
      nome: 'Salto da Fera', dono: 'fera_marcada', copiavel: true, janela: [0, 0.9], custo: 24,
      prep: 0.5, exec: 0.7, rec: 0.9, vuln: 1.2, alcance: [140, 560], recarga: 7, peso: 3, armadura: true,
      som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'zero', segue: 0.45, aviso: 1.15, ativo: 0.2, sprite: 'terra_rachadura', esc: 2.0, cor: '200,150,90', dano: 20, knock: 300, up: -340, tremor: 0.5, ref: 'pouso' },
        { em: 0.5, faz: 'salto', para: 'pouso', dur: 0.65 },
      ],
    },
    investida_fera: {
      nome: 'Investida da Fera', dono: 'fera_marcada', copiavel: true, janela: [0, 0.75], custo: 22,
      prep: 0.7, exec: 0.5, rec: 0.8, vuln: 0.8, alcance: [220, 700], recarga: 6, peso: 2,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.7, faz: 'investida', vel: 640, dur: 0.5, w: 160, h: 170, dano: 18, knock: 360, poeira: true, cor: '200,150,90' }],
    },
    caca_fera: { nome: 'Caçada', dono: 'fera_marcada', copiavel: false, janela: [0, 0], custo: 0, tipo: 'combo', seq: ['salto_fera', 'investida_fera'], pausa: 0.35, alcance: [180, 560], recarga: 12, peso: 2 },

    // ---- Comandante Fozag (C11): general de turbante, sem magia. Golpes físicos reforçados.
    golpe_comandante: {
      nome: 'Golpe do Comandante', dono: 'comandante_fozag', copiavel: true, janela: [0.1, 0.9], custo: 20,
      prep: 0.8, exec: 0.3, rec: 0.9, vuln: 1.1, alcance: [0, 420], recarga: 6.5, peso: 3,
      som: { prep: 'esp_lamina', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'frente', dist: 62, aviso: 0.8, ativo: 0.16, sprite: 'terra_rachadura', esc: 1.5, cor: '210,180,140', dano: 22, knock: 300 },
        { em: 0.8, faz: 'onda', sprite: 'terra_onda', esc: 0.85, vel: 300, alcance: 420, dano: 9, cor: '210,180,140' },
      ],
    },
    investida_comandante: {
      nome: 'Investida', dono: 'comandante_fozag', copiavel: true, janela: [0, 0.7], custo: 20,
      prep: 0.6, exec: 0.36, rec: 0.7, vuln: 0.7, alcance: [160, 460], recarga: 6, peso: 2,
      som: { prep: 'growl', exec: 'esp_lamina' },
      acoes: [{ em: 0.6, faz: 'investida', vel: 600, dur: 0.36, w: 76, h: 96, dano: 16, knock: 300, poeira: true, cor: '210,180,140' }],
    },
    ordem_comandante: { nome: 'Ordem de Ataque', dono: 'comandante_fozag', copiavel: false, janela: [0, 0], custo: 0, tipo: 'combo', seq: ['investida_comandante', 'golpe_comandante'], pausa: 0.3, alcance: [180, 460], recarga: 11, peso: 2 },

    // ---- Cavaleiro Fozag (C14): montado. Carga longa e pisoteio.
    carga_cavaleiro: {
      nome: 'Carga', dono: 'cavaleiro_fozag', copiavel: true, janela: [0, 1.0], custo: 26,
      prep: 1.0, exec: 0.95, rec: 0.9, vuln: 1.2, alcance: [240, 900], recarga: 7.5, peso: 3,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 1.0, faz: 'investida', vel: 600, dur: 0.95, w: 150, h: 150, dano: 24, knock: 420, poeira: true, cor: '200,180,150' }],
    },
    pisoteio_cavaleiro: {
      nome: 'Pisoteio', dono: 'cavaleiro_fozag', copiavel: true, janela: [0.1, 0.9], custo: 22,
      prep: 0.85, exec: 0.3, rec: 0.9, vuln: 1.0, alcance: [0, 340], recarga: 7, peso: 2,
      som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'frente', dist: 95, aviso: 0.85, ativo: 0.18, sprite: 'terra_rachadura', esc: 2.0, cor: '200,180,150', dano: 18, knock: 320, tremor: 0.5 },
        { em: 0.85, faz: 'onda', ambos: true, sprite: 'terra_onda', esc: 0.85, vel: 300, alcance: 460, dano: 9, cor: '200,180,150' },
      ],
    },

    // ======================= ELITES E COMUNS (só onde combina) =======================
    machadada_bruto: {   // Bruto Fozag: machado no chão
      nome: 'Machadada', dono: 'bruto_fozag', copiavel: true, janela: [0.1, 0.9], custo: 18,
      prep: 0.85, exec: 0.3, rec: 1.0, vuln: 0.9, alcance: [0, 300], recarga: 8, peso: 1,
      som: { prep: 'growl', exec: 'esp_terra' },
      acoes: [
        { em: 0.0, faz: 'area', alvos: 'frente', dist: 62, aviso: 0.85, ativo: 0.16, sprite: 'terra_rachadura', esc: 1.3, cor: '210,180,140', dano: 20, knock: 300 },
        { em: 0.85, faz: 'onda', sprite: 'terra_onda', esc: 0.7, vel: 280, alcance: 300, dano: 8, cor: '210,180,140' },
      ],
    },
    estocada_dupla: {    // Lâmina Fozag: duas estocadas curtas
      nome: 'Estocada Dupla', dono: 'lamina_fozag', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.5, exec: 0.7, rec: 0.7, alcance: [90, 300], recarga: 7, peso: 1,
      som: { prep: 'esp_lamina', exec: 'esp_lamina' },
      acoes: [
        { em: 0.5, faz: 'investida', vel: 560, dur: 0.15, w: 60, h: 76, dano: 9, knock: 160 },
        { em: 0.9, faz: 'investida', vel: 560, dur: 0.15, w: 60, h: 76, dano: 9, knock: 220 },
      ],
    },
    ceifa_giratoria: {   // Ceifador: gira as garras e corta dos dois lados
      nome: 'Ceifa Giratória', dono: 'ceifador', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.7, exec: 0.35, rec: 0.8, alcance: [0, 160], recarga: 7, peso: 1,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.0, faz: 'area', alvos: 'volta', dist: 52, aviso: 0.7, ativo: 0.2, forma: { w: 96, h: 90 }, cor: '200,60,60', dano: 15, knock: 260, corte: true }],
    },
    frasco_construto: {  // Construto de Laboratório: arremessa o frasco do tubo, que explode onde cai (DECISÃO DE PRODUÇÃO)
      nome: 'Frasco Explosivo', dono: 'construto_lab', copiavel: true, janela: [0, 0.65], custo: 20,
      prep: 0.65, exec: 0.3, rec: 0.7, alcance: [140, 520], recarga: 6.5, peso: 1,
      carga: { sprite: 'fogo_orbe_carga', onde: 'mao', esc: 1.2 },
      som: { prep: 'esp_carga', exec: 'swing' },
      acoes: [{ em: 0.65, faz: 'proj', arco: 0.9, sprite: 'fogo_bola', quadro: 2, esc: 0.9, alcance: 900, dano: 8, raio: 12, cor: '255,150,60', marca: true,
        explode: { sprite: 'explosao_fogo', esc: 1.0, dano: 14, knock: 260, som: 'esp_explosao' } }],
    },
    cuspe_acido: {       // Aranha Úmida: o bestiário diz que cospe ácido; a poça fica um tempo no chão (DECISÃO DE PRODUÇÃO no visual)
      nome: 'Cuspe Ácido', dono: 'aranha_umida', copiavel: true, janela: [0, 0.6], custo: 16,
      prep: 0.55, exec: 0.3, rec: 0.6, alcance: [110, 420], recarga: 6, peso: 1,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.55, faz: 'proj', arco: 0.7, sprite: 'fogo_bola', quadro: 1, filtro: TI.verde_acido, esc: 0.7, alcance: 700, dano: 6, raio: 10, cor: '140,220,90', marca: true,
        poca: { dur: 2.6, tick: 0.7, dano: 4, sprite: 'fogo_chao', filtro: TI.verde_acido, esc: 0.9, forma: { w: 60, h: 26 } } }],
    },
    mergulho_gargula: {  // Gárgula do Deserto: mergulho rasante
      nome: 'Mergulho', dono: 'criatura_voadora', copiavel: false, janela: [0, 0], custo: 0,
      prep: 0.6, exec: 0.38, rec: 0.7, alcance: [150, 460], recarga: 6, peso: 1,
      som: { prep: 'growl', exec: 'bite' },
      acoes: [{ em: 0.6, faz: 'investida', vel: 640, dur: 0.38, w: 80, h: 76, dano: 14, knock: 280, poeira: true }],
    },
  };

  // ---------- quem usa o quê, e as fases dos chefes ----------
  // esp: especiais da fase 1. fases: [{ vida (fração ≤), esp, recargaMul, gap, aviso }]; a primeira é a fase 1.
  // gap: intervalo mínimo entre dois especiais. vulnMul: multiplicador de dano na janela de vulnerabilidade.
  const F = (vida, esp, o) => Object.assign({ vida, esp }, o || {});
  V.ESPECIAIS_DE = {
    elysia_onsep: { gap: 1.6, fases: [F(1, ['estacas_runicas']), F(0.5, ['estacas_runicas', 'sopro_runico'], { recargaMul: 0.85, aviso: 'As runas de Elysia brilham mais forte.' })] },
    liam_vanires: { gap: 1.8, fases: [F(1, ['fenda_de_terra', 'codigo_de_prata']), F(0.5, ['fenda_de_terra', 'codigo_de_prata', 'linha_de_terra'], { recargaMul: 0.85, aviso: 'Liam crava a espada na areia. A arena treme.' })] },
    gareth_aron: { gap: 1.6, fases: [F(1, ['machado_trovejante', 'nucleo_de_propulsao']), F(0.5, ['trovao_duplo', 'nucleo_de_propulsao', 'propulsao_e_trovao'], { recargaMul: 0.85, aviso: 'Faíscas correm pelo machado de Gareth.' })] },
    isis_boamek: { gap: 1.5, fases: [F(1, ['adagas_envenenadas', 'cupula_da_heranca']), F(0.33, ['adagas_envenenadas', 'cupula_da_heranca'], { recargaMul: 0.8 })] },
    draven_boamek: { gap: 1.4, fases: [F(1, ['estocada_sombria', 'chuva_de_punhais', 'bomba_de_fumaca']), F(0.5, ['estocada_sombria', 'chuva_de_punhais', 'fumaca_e_estocada'], { recargaMul: 0.85, aviso: 'Draven some e reaparece cada vez mais rápido.' })] },
    kael_koani: { gap: 1.8, fases: [F(1, ['issen_kurayami', 'kuroi_kekkai']), F(0.5, ['issen_kurayami', 'kuroi_kekkai', 'pantano_dos_mortos'], { recargaMul: 0.9 })] },
    blade_fozag: { gap: 2, fases: [F(1, ['brincadeira_mortal'])] },
    colosso: { gap: 1.6, fases: [F(1, ['pisao_alfa', 'investida_alfa']), F(0.6, ['pisao_alfa', 'investida_alfa', 'rochedos_alfa'], { recargaMul: 0.85, aviso: 'O Alfa ruge. O chão inteiro treme.' }), F(0.3, ['pisao_alfa', 'investida_alfa', 'rochedos_alfa', 'furia_alfa'], { recargaMul: 0.75, gap: 1.1, aviso: 'O Alfa enlouquece de raiva.' })] },
    coletivo: { gap: 1.7, fases: [F(1, ['tentaculos_coletivo', 'chicote_coletivo']), F(0.5, ['tentaculos_coletivo', 'chicote_coletivo', 'ninho_de_tentaculos'], { recargaMul: 0.85, aviso: 'As seis cabeças gritam juntas.' })] },
    casca_roxa: { gap: 1.6, fases: [F(1, ['orbe_roxo', 'espinhos_roxos']), F(0.5, ['orbe_roxo', 'espinhos_roxos', 'estouro_roxo'], { recargaMul: 0.85, aviso: 'A essência roxa ferve na carapaça.' })] },
    leviata: { gap: 1.8, fases: [F(1, ['bote_leviata', 'cauda_leviata']), F(0.4, ['bote_leviata', 'cauda_leviata'], { recargaMul: 0.75, aviso: 'A Coisa se agita na água escura.' })] },
    fera_marcada: { gap: 1.6, fases: [F(1, ['salto_fera', 'investida_fera']), F(0.5, ['salto_fera', 'investida_fera', 'caca_fera'], { recargaMul: 0.85, aviso: 'A Fera Marcada bufa e cava a areia.' })] },
    comandante_fozag: { gap: 1.6, fases: [F(1, ['golpe_comandante', 'investida_comandante']), F(0.5, ['golpe_comandante', 'investida_comandante', 'ordem_comandante'], { recargaMul: 0.85, aviso: 'O Comandante ergue a lâmina: "Sem piedade!"' })] },
    cavaleiro_fozag: { gap: 1.8, fases: [F(1, ['carga_cavaleiro', 'pisoteio_cavaleiro']), F(0.5, ['carga_cavaleiro', 'pisoteio_cavaleiro'], { recargaMul: 0.8, aviso: 'O cavalo empina. O Cavaleiro aperta as rédeas.' })] },
    bruto_fozag: { gap: 3, fases: [F(1, ['machadada_bruto'])] },
    lamina_fozag: { gap: 3, fases: [F(1, ['estocada_dupla'])] },
    ceifador: { gap: 3, fases: [F(1, ['ceifa_giratoria'])] },
    construto_lab: { gap: 3, fases: [F(1, ['frasco_construto'])] },
    aranha_umida: { gap: 3, fases: [F(1, ['cuspe_acido'])] },
    criatura_voadora: { gap: 3, fases: [F(1, ['mergulho_gargula'])] },
  };

  // Liga às criaturas (data/enemies.js já carregado). Monstros fora desta lista seguem só com o ataque físico.
  for (const k in V.ESPECIAIS_DE) if (V.ENEMIES && V.ENEMIES[k]) V.ENEMIES[k].esp = V.ESPECIAIS_DE[k];

  // Sons dos especiais por arquivo (data/sons.js não é editado: os eventos entram em src/especiais.js
  // por cima de V.SONS.eventos). Descrições dos arquivos em docs/AUDIO.md.
  V.ESPECIAIS_SONS = {
    esp_fogo: { som: 'sfx/especial_1' },
    esp_labareda: { som: 'sfx/especial_2' },
    esp_carga: { som: 'sfx/especial_3', vol: 0.7 },
    esp_sombra: { som: 'sfx/especial_4', vol: 0.8 },
    esp_terra: { som: 'sfx/especial_4' },
    esp_supremo: { som: 'sfx/especial_5' },
    esp_brilho: { som: 'sfx/especial_6', vol: 0.7 },
    esp_explosao: { som: 'sfx/especial_7' },
    esp_raio: { som: 'sfx/especial_3' },
    esp_vento: { var: 'swoosh' },
    esp_lamina: { var: 'lamina_inimigo' },
    esp_bloqueio: { som: 'sfx/metal_clang' },
    esp_fase: { som: 'sfx/aura', vol: 0.6 },
  };
})();
