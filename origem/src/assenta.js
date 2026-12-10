(function (V) {
  'use strict';
  // Nada enterrado no relevo (varredura de 14/11): placa, ponto de exame, item, pessoa ou porta posta na linha do
  // chão de baixo, mas numa coluna onde o terreno sobe (degrau, duna, trecho estendido das áreas de caça), ficava
  // dentro da pedra: invisível e fora do alcance de Zero. Ao instalar, cada uma sobe para a superfície da coluna.
  const AS = (V.assenta = {});
  const TIPOS = /^(sign|ponto|item|material|npc|pessoa|deco|bancada|cooking|fogueira|predio|casa|tc_porta|mecanismo|quebravel|water|chest|bau|protegido|conversa|alvo_defesa)$/;
  AS.sala = function (R) {
    if (!R || !R.grid) return 0; let n = 0;
    for (const e of R.entities) {
      if (e.tx == null || !TIPOS.test(e.type || '')) continue;
      const ty = e.ty != null ? e.ty : 10, tx = Math.floor(e.tx);
      if (tx < 0 || tx >= R.w || ty < 1 || !R.grid[ty - 1] || R.grid[ty - 1][tx] !== 1) continue;
      let y = ty - 1; while (y > 0 && R.grid[y - 1][tx] === 1) y--;
      if (y < 2) continue;                       // coluna cheia até o teto: parede de verdade, deixa como está
      e.ty = y; n++;
    }
    return n;
  };
  AS.instala = function () { if (AS._ok) return; AS._ok = true; AS.n = 0; for (const id in V.ROOMS) AS.n += AS.sala(V.ROOMS[id]); };
})((window.V = window.V || {}));
