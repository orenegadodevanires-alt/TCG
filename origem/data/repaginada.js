(function (V) {
  'use strict';
  // Repaginada 11/12 (pedido do autor): "pode remover por completo o morro de areia, não consigo gostar dele".
  // Os montes de areia das salas de história somem: as colunas elevadas que desciam inteiras até o chão viram
  // chão plano. Nada dependia deles (nenhuma plataforma ou saída); o que estava em cima desce para o chão.
  // Os mapas originais ficam intactos: isto roda depois deles, ao carregar.
  const MONTES = {
    campo: [[74, 78]], duna: [[28, 31]], aldeia: [[28, 29]], dunas_a: [[14, 17], [44, 48]],
    dunas_b: [[48, 51]], c1_sucata: [[20, 25]], c2_rota: [[22, 26], [52, 55]],
  };
  const R = V.ROOMS || {};
  for (const id in MONTES) {
    const sala = R[id]; if (!sala || !sala.grid) continue;
    const g = sala.grid, h = sala.h;
    // chão da sala: a primeira linha sólida mais comum
    const conta = {};
    for (let x = 0; x < sala.w; x++) for (let y = 1; y < h; y++) if (g[y][x] === 1) { conta[y] = (conta[y] || 0) + 1; break; }
    const base = +Object.keys(conta).sort((a, b) => conta[b] - conta[a])[0];
    for (const [a, b] of MONTES[id]) {
      for (let x = a; x <= b; x++) for (let y = 1; y < base; y++) if (g[y][x] === 1) g[y][x] = 0;
      for (const e of sala.entities || []) if (e.tx >= a - 1 && e.tx <= b + 1 && e.ty < base && e.ty >= base - 3) e.ty = base;
    }
    delete sala._rampas; delete sala._semColisao; delete sala._perfil;
  }
})(window.V = window.V || {});
