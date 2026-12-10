window.V = window.V || {};
// Que conjunto de cenário pintado (assets/tiles/<conjunto>, montado por tools/montar_cenarios.py)
// cada sala usa. A sala pode mandar direto (room.tiles); senão vale este mapa; senão o ambiente do fundo.
// Conjunto que não existe em disco = a sala volta para a arte procedural, sem quebrar.
V.TILESET_POR_SALA = {
  // interiores do deserto: postos, abrigos, celeiros, a forja
  posto: 'abrigo', abrigo: 'abrigo', celeiro: 'abrigo', quartel: 'abrigo', camara_campo: 'abrigo', cofre_sino: 'abrigo', forja: 'abrigo',
  // cânion e rochas ao ar livre
  garganta: 'rochas', ponte: 'rochas', mirante: 'rochas', torre: 'rochas', trilha_leste: 'rochas', observatorio: 'rochas', ruinas_a: 'rochas',
  galerias: 'esgoto', cisterna: 'esgoto',
  caverna_a: 'caverna', caverna_b: 'caverna', caverna_c: 'caverna', campo_oculto: 'caverna',
  lab_a: 'lab', lab_b: 'lab', lab_c: 'lab', lab_d: 'lab',
  ruinas_b: 'ruinas', ruinas_c: 'ruinas', ruinas_d: 'ruinas',
  posto_leste: 'fortaleza', desf_b: 'fortaleza', desf_d: 'fortaleza', fort_a: 'fortaleza', fort_b: 'fortaleza', prov_d: 'fortaleza',
  fort_c: 'masmorra', fort_d: 'masmorra',
  sub_a: 'subsolo', sub_b: 'subsolo', sub_c: 'subsolo', sub_d: 'subsolo',
  est_b: 'estrada', est_c: 'estrada', est_d: 'estrada',
  val_a: 'cidade', val_b: 'cidade', val_c: 'cidade', val_d: 'cidade', val_e: 'cidade',
  col_a: 'cidade', col_b: 'coliseu', col_c: 'cidade', col_d: 'coliseu',
};
V.TILESET_POR_AMBIENTE = {
  deserto: 'deserto', rochas: 'rochas', fortaleza: 'fortaleza', cidade: 'cidade',
  masmorra: 'masmorra', esgoto: 'esgoto', caverna: 'caverna', subsolo: 'subsolo',
};
