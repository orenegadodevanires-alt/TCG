/* Sprites do holograma de combate (remaster 16/12/2026). Só o holograma usa; a arte das cartas não muda.
   n = quadros na tira, fw/fh = tamanho de um quadro (px), fps = velocidade.
   - origem: sprites já existentes de A Origem (líderes dos clãs), reempacotados em quadros iguais.
   - gemini: pintados no Gemini a partir da arte oficial da carta; respiração de 6 quadros (tronco sobe/desce). */
window.TCG_HOLO = {
  // A Origem (animação original do jogo)
  'exo-001': { arquivo: 'assets/holo/drakar.webp', n: 12, fw: 45, fh: 132, fps: 8, fonte: 'origem' },
  'qm-016': { arquivo: 'assets/holo/ludo.webp', n: 12, fw: 65, fh: 138, fps: 8, fonte: 'origem' },
  'rk-001': { arquivo: 'assets/holo/rokan.webp', n: 12, fw: 46, fh: 136, fps: 8, fonte: 'origem' },
  'bk-004': { arquivo: 'assets/holo/vex.webp', n: 12, fw: 56, fh: 138, fps: 8, fonte: 'origem' },
  // Gemini (personagens UL sem sprite no jogo)
  'zr-ul01': { arquivo: 'assets/holo/zr-ul01.webp', n: 6, fw: 90, fh: 152, fps: 5, fonte: 'gemini' },
  'zr-ul03': { arquivo: 'assets/holo/zr-ul03.webp', n: 6, fw: 240, fh: 149, fps: 5, fonte: 'gemini' },   // Zero Minaga montado no Mortharyn
  'lo-003': { arquivo: 'assets/holo/lo-003.webp', n: 6, fw: 77, fh: 152, fps: 5, fonte: 'gemini' },
  'ko-003': { arquivo: 'assets/holo/ko-003.webp', n: 6, fw: 96, fh: 152, fps: 5, fonte: 'gemini' },
  'sk-032': { arquivo: 'assets/holo/sk-032.webp', n: 6, fw: 100, fh: 152, fps: 5, fonte: 'gemini' },
  'mn-002': { arquivo: 'assets/holo/mn-002.webp', n: 6, fw: 121, fh: 152, fps: 5, fonte: 'gemini' },
  'mn-006': { arquivo: 'assets/holo/mn-006.webp', n: 6, fw: 118, fh: 152, fps: 5, fonte: 'gemini' },
  'mn-007': { arquivo: 'assets/holo/mn-007.webp', n: 6, fw: 240, fh: 174, fps: 4, fonte: 'gemini' },
  'ar-008': { arquivo: 'assets/holo/ar-008.webp', n: 6, fw: 118, fh: 152, fps: 5, fonte: 'gemini' },
  'ec-001': { arquivo: 'assets/holo/ec-001.webp', n: 6, fw: 107, fh: 152, fps: 5, fonte: 'gemini' },
  'ec-033': { arquivo: 'assets/holo/ec-033.webp', n: 6, fw: 117, fh: 152, fps: 5, fonte: 'gemini' },
  'qm-008': { arquivo: 'assets/holo/qm-008.webp', n: 6, fw: 105, fh: 152, fps: 5, fonte: 'gemini' },
  'qm-029': { arquivo: 'assets/holo/qm-029.webp', n: 6, fw: 82, fh: 152, fps: 5, fonte: 'gemini' },
  'qm-040': { arquivo: 'assets/holo/qm-040.webp', n: 6, fw: 105, fh: 152, fps: 5, fonte: 'gemini' },
};
// Mais sprites de A Origem (cena de batalha, 16/12/2026): mesmo personagem = mesmo sprite
(function (H) {
  const O = (arq, fw, fh) => ({ arquivo: 'assets/holo/' + arq + '.webp', n: 12, fw, fh, fps: 8, fonte: 'origem' });
  const S = {
    bento: O('bento', 66, 132), okoda: O('okoda', 80, 140), blade: O('blade', 63, 114), draven: O('draven', 66, 137),
    gareth: O('gareth', 51, 131), isis: O('isis', 62, 120), kael: O('kael', 55, 124), liam: O('liam', 70, 124),
    zero: { arquivo: 'assets/holo/zero.webp', n: 8, fw: 48, fh: 128, fps: 8, fonte: 'origem' },   // Zero criança (só cartas da infância)
  };
  const usa = (fonte, ids) => ids.forEach((id) => { H[id] = H[id] || Object.assign({}, typeof fonte === 'string' ? H[fonte] || S[fonte] : fonte); });
  // Gemini, lote 3 (18/12/2026): UM sprite por carta, com a roupa/armas/efeitos daquela arte,
  // para dar pra saber qual carta é qual quando duas do mesmo personagem estão em campo.
  // Vem antes dos usa(): carta com sprite próprio não herda o do personagem.
  [['zr-002', 110], ['zr-003', 105], ['zr-004-zero-fozag', 99], ['rk-002', 47], ['zl-ex001', 103], ['zl-ex003', 84],
   ['zb-003', 113], ['bk-002', 99], ['bk-003', 111], ['bk-005', 90], ['ar-002', 95], ['ar-003', 86], ['kk-002', 75], ['kk-003', 78],
   ['zl-002', 106], ['zl-007-liam-vanires', 96], ['qm-017', 97], ['lo-001', 87], ['lo-002', 71], ['ko-001', 86], ['ko-002', 62],
   ['sk-001', 100], ['sk-002', 100], ['sk-003', 100], ['sk-005', 100], ['sk-006', 108], ['sk-020', 100], ['sk-031', 100],
   ['mn-001', 101], ['qm-001', 121], ['qm-002', 121], ['qm-030', 86], ['ao-002', 86], ['ao-003', 87], ['ao-004-origami', 71],
   ['zl-ex004', 127], ['jv-001', 120], ['jv-003', 115], ['jv-016', 66], ['mn-004', 88], ['qm-003', 100], ['ar-005', 98], ['bk-007', 91],
   ['mn-005', 65],   // "O Garoto Minaga": Zero adolescente, cachecol vermelho, cabelo branco
  ].forEach(([id, fw]) => { H[id] = { arquivo: 'assets/holo/' + id + '.webp', n: 6, fw, fh: 152, fps: 5, fonte: 'gemini' }; });
  usa('bento', ['jv-011']);
  usa('okoda', ['zl-007-okoda-vanires', 'zl-ex001', 'zl-ex003']);
  usa('blade', ['zb-002', 'zb-003']);
  usa('draven', ['bk-001', 'bk-002', 'bk-003']);
  usa('gareth', ['ar-001', 'ar-002', 'ar-003']);
  usa('isis', ['bk-008']);
  usa('kael', ['kk-001', 'kk-002', 'kk-003']);
  usa('liam', ['zl-001', 'zl-002', 'zl-007-liam-vanires']);
  usa('zero', ['zr-leg01']);            // só a carta de lore "Zero Fozag Criança" (não entra em duelo)
  usa('qm-016', ['qm-017']);            // Ludo Fozag
  usa('bk-004', ['bk-005']);            // Vex Boamek
  // outras cartas do mesmo personagem reaproveitam o sprite já feito
  usa('lo-003', ['lo-001', 'lo-002']);
  usa('ko-003', ['ko-001', 'ko-002']);
  usa('sk-032', ['sk-001', 'sk-002', 'sk-003', 'sk-005', 'sk-006', 'sk-020', 'sk-031']);
  usa('mn-002', ['mn-001', 'qm-001', 'qm-002']);   // Asura Minaga
  usa('qm-029', ['qm-030']);            // Goraka
  usa(Object.assign({}, H['mn-007'], { filtro: 'grayscale(1) sepia(.25) brightness(.85)' }), ['mn-008']);   // Abyssol petrificado
  // Gemini, lote 2 (cena de batalha): [id, largura do quadro, altura]
  const G = (id, fw, fh) => { H[id] = { arquivo: 'assets/holo/' + id + '.webp', n: 6, fw, fh, fps: 5, fonte: 'gemini' }; };
  [['zr-001', 99, 152], ['zr-ul02', 115, 152], ['ao-001', 87, 152], ['zl-009', 95, 152], ['zl-ex002', 133, 152], ['jv-002', 120, 152],
   ['mn-003', 100, 152], ['mn-009', 158, 152], ['mn-010', 165, 152], ['ar-004', 106, 152], ['ar-006', 95, 152], ['ar-007', 143, 152],
   ['ar-009', 98, 152], ['ar-010', 132, 152], ['bk-006', 132, 152], ['bk-009', 90, 152], ['bk-010', 79, 152], ['ec-002', 157, 152],
   ['ec-007', 133, 152], ['ec-008', 97, 152], ['ec-013', 109, 152], ['ec-014', 119, 152], ['ec-019', 81, 152],
   ['ec-020', 101, 152], ['ec-025', 100, 152], ['ec-026', 131, 152], ['ec-031', 105, 152], ['ec-032', 116, 152], ['ec-037', 91, 152],
   ['ec-038', 136, 152], ['ec-042', 147, 152], ['ec-043', 66, 152], ['ec-047', 104, 152],
   ['qm-004', 114, 152], ['qm-005', 163, 152], ['qm-006', 150, 152], ['qm-007', 142, 152], ['qm-009', 123, 152], ['qm-018', 141, 152],
   ['qm-019', 141, 152], ['qm-020', 96, 152], ['qm-021', 108, 152], ['qm-031', 127, 152], ['qm-032', 138, 152],
   ['qm-033', 153, 152], ['qm-045', 144, 152],
  ].forEach((a) => G(a[0], a[1], a[2]));
  usa('zr-001', ['zr-002', 'zr-003', 'zr-004-zero-fozag', 'mn-005']);   // Zero Fozag (mn-005 "O Garoto Minaga" = Zero jovem, não criança)   // Zero Fozag
  usa('ao-001', ['ao-002', 'ao-003', 'ao-004-origami']);      // Aryk Onsep
  usa('zl-ex002', ['zl-ex004']);                              // Jade Vanires
  usa('jv-002', ['jv-001', 'jv-003', 'jv-016']);              // John Vanberk
  usa('mn-003', ['mn-004', 'qm-003']);                        // Tessy Minaga
  usa('ar-004', ['ar-005']);                                  // Roger Aron
  usa('bk-006', ['bk-007']);                                  // Lyra Boamek
})(window.TCG_HOLO);
