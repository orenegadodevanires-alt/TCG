window.V = window.V || {};
// Campo de Descarte repaginado (18/11/2026): gerado por tools/campo_deserto.py a partir das folhas do autor.
// Só o primeiro mapa usa este conjunto e este fundo; a lógica da sala (grade, entidades, puzzles) não muda.
(function () {
  const T = V.TILESETS = V.TILESETS || {}, D = T.deserto || {};
  T.campo = {
    chao: { file: 'campo/chao.webp', topo: 24, w: 960, h: 154 },
    chao_ini: D.chao_ini, chao_fim: D.chao_fim, massa: D.massa,
    duna: { file: 'campo/duna.webp', w: 822, h: 48 },
    interno: false, plat: D.plat,
    props: { colunas: [], deco: [{"file": "campo/deco_ossada.png", "w": 120, "h": 62, "nome": "ossada"}, {"file": "campo/deco_potes.png", "w": 91, "h": 50, "nome": "potes"}, {"file": "campo/deco_ossos_cranio.png", "w": 75, "h": 40, "nome": "ossos_cranio"}, {"file": "campo/deco_costelas.png", "w": 92, "h": 40, "nome": "costelas"}, {"file": "campo/deco_cranio_trapos.png", "w": 83, "h": 48, "nome": "cranio_trapos"}, {"file": "campo/deco_pedra_corrente.png", "w": 86, "h": 52, "nome": "pedra_corrente"}, {"file": "campo/deco_armas_largadas.png", "w": 85, "h": 70, "nome": "armas_largadas"}, {"file": "campo/deco_estandarte.png", "w": 63, "h": 150, "nome": "estandarte"}, {"file": "campo/deco_caixote_pano.png", "w": 91, "h": 66, "nome": "caixote_pano"}, {"file": "campo/deco_madeira_teia.png", "w": 114, "h": 80, "nome": "madeira_teia"}, {"file": "campo/deco_potes_quebrados.png", "w": 69, "h": 46, "nome": "potes_quebrados"}, {"file": "campo/deco_cranios.png", "w": 76, "h": 54, "nome": "cranios"}] },
  };
  V.TILESET_POR_SALA = V.TILESET_POR_SALA || {}; V.TILESET_POR_SALA.campo = 'campo';
  V.BGS = V.BGS || {}; V.BGS.campo = [{"file": "campo_0.webp", "w": 3370, "h": 420, "f": 0.04, "hf": 0.4, "yf": 0.8, "solid": false, "unico": true}, {"file": "campo_1.webp", "w": 3538, "h": 420, "f": 0.12, "hf": 0.42, "yf": 0.89, "solid": false, "unico": true}, {"file": "campo_2.webp", "w": 3370, "h": 420, "f": 0.24, "hf": 0.5, "yf": 0.97, "solid": false, "unico": true}];
  // repaginada 11/12: o Campo abre o jogo com o deserto pintado (a Valkyria caída ao fundo). campo_0..2 ficam na pasta.
  if (V.BGS.deserto && V.BGS.deserto[0] && V.BGS.deserto[0].nitido) V.BGS.campo = V.BGS.deserto.map((d) => Object.assign({}, d));
})();
