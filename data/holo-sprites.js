/* Sprites do holograma de combate (remaster 16/12/2026). Só o holograma usa; a arte das cartas não muda.
   n = quadros na tira, fw/fh = tamanho de um quadro (px), fps = velocidade.
   - origem: sprites já existentes de A Origem (líderes dos clãs), reempacotados em quadros iguais.
   - gemini: pintados no Gemini a partir da arte oficial da carta; respiração de 6 quadros (tronco sobe/desce). */
window.TCG_HOLO = {
  // A Origem (animação original do jogo)
  'exo-001': { arquivo: 'assets/holo/drakar.webp', n: 12, fw: 45, fh: 132, fps: 8, fonte: 'origem' },
  'qm-016': { arquivo: 'assets/holo/ludo.webp', n: 12, fw: 65, fh: 138, fps: 8, fonte: 'origem' },
  'rk-001': { arquivo: 'assets/holo/rokan.webp', n: 12, fw: 46, fh: 136, fps: 8, fonte: 'origem' },
  'rk-002': { arquivo: 'assets/holo/rokan.webp', n: 12, fw: 46, fh: 136, fps: 8, fonte: 'origem' },
  'bk-004': { arquivo: 'assets/holo/vex.webp', n: 12, fw: 56, fh: 138, fps: 8, fonte: 'origem' },
  // Gemini (personagens UL sem sprite no jogo)
  'zr-ul01': { arquivo: 'assets/holo/zr-ul01.webp', n: 6, fw: 90, fh: 152, fps: 5, fonte: 'gemini' },
  'zr-ul03': { arquivo: 'assets/holo/zr-ul03.webp', n: 6, fw: 103, fh: 152, fps: 5, fonte: 'gemini' },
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
