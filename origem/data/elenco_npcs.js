window.V = window.V || {};
// Elenco de NPCs com animação (Equipe 3, 11/11/2026). Sprites em assets/npcs/<sprite>/ (V.NPCSPR, tools/build_actors_novos.py).
//
// API para a Equipe 5 (rotinas):
//   V.ELENCO[id] = { sprite, nome, h, idade, novo, fonteMov, anims: { idle, talk, wave, walk, fuga } }
//     sprite  chave em V.NPCSPR / V.art.stat (o que vai em spr: de um NPC)
//     h       altura de desenho em px de tela (Zero aos 6 anos = 96 px)
//     anims   nome da animação no atlas para cada papel (walk ausente = o desenho faz a passada sobre o idle)
//     fonteMov folha do autor (org/npcs/<fonteMov>_{anda,fuga}.png) de onde vieram walk e fuga
//     novo    true = sem correspondente no jogo antes de 11/11 (personagem livre para rotinas novas)
//   V.elenco.npc(id, extra)  -> registra e devolve a chave de V.NPCS ('el_<id>') pronta para { type: 'pessoa', npc: ... }
//     extra: { name, filtro, esc } (filtro de cor para variar moradores que dividem o mesmo sprite)
//   Também ficam prontos em V.NPCS_EXTRA como 'el_<id>' (com o nome padrão).
// O desenho escolhe sozinho: idle parado, talk quando a fala na caixa de diálogo é deste NPC,
// wave uma vez quando Zero chega perto (até 150 px), walk quando anda, fuga quando foge de monstro ou corre.
(function (V) {
  'use strict';
  const E = (V.ELENCO = {
    // correspondentes das ilustrações antigas (as chaves antigas de sprite agora usam estas folhas)
    fazendeiro:       { sprite: 'fazendeiro',       nome: 'Fazendeiro',            h: 128, idade: 'adulto' },
    ajudante_fazenda: { sprite: 'ferramenteiro',    nome: 'Ajudante da fazenda',   h: 128, idade: 'adulto' },
    carriola:         { sprite: 'carroceiro',       nome: 'Carroceiro',            h: 124, idade: 'adulto' },
    velho_aldeao:     { sprite: 'herbalista',       nome: 'Velho aldeão',          h: 120, idade: 'idoso' },
    mulher_aldea:     { sprite: 'mulher_jarra',     nome: 'Aldeã',                 h: 120, idade: 'adulta' },
    garota:           { sprite: 'menina',           nome: 'Garota',                h: 98,  idade: 'criança' },
    garoto:           { sprite: 'menino',           nome: 'Garoto',                h: 104, idade: 'criança mais velha' },
    // sem correspondente no jogo: elenco disponível
    jovem_aldeao:     { sprite: 'jovem_aldeao',     nome: 'Jovem aldeão',          h: 122, idade: 'jovem adulto', novo: true },
    mercador_armas:   { sprite: 'mercador_armas',   nome: 'Mercador de armas',     h: 128, idade: 'adulto', novo: true },
    mercadora_pocoes: { sprite: 'mercadora_pocoes', nome: 'Mercadora de poções',   h: 116, idade: 'idosa', novo: true },
    senhor_aldeia:    { sprite: 'senhor_aldeia',    nome: 'Senhor da aldeia',      h: 124, idade: 'adulto maduro', novo: true },
  });
  for (const id in E) E[id].anims = { idle: 'idle', talk: 'talk', wave: 'wave' };
  // Equipe D (Operação 08, 12/11/2026): caminhada e fuga com medo (tools/build_npcs_movimento.py). Cada folha do
  // autor em novos_assets_1211/org/npcs casou com um NPC que já existia (mesma roupa e rosto): nenhum id novo.
  // walk = andar (o quadro avança pela distância real), fuga = correr de monstro (e pressa acima da caminhada).
  const MOV = { fazendeiro: 'lavrador_enxada', ajudante_fazenda: 'ferreiro_martelo', carriola: 'fazendeiro_chapeu', velho_aldeao: 'velho_cajado',
    mulher_aldea: 'mulher_jarro', garota: 'moca', garoto: 'rapaz', jovem_aldeao: 'cabelo_longo_cajado', mercador_armas: 'mercador_turbante',
    mercadora_pocoes: 'mercadora_pocoes', senhor_aldeia: 'viajante_mochila' };
  for (const id in MOV) if (E[id]) { E[id].anims.walk = 'walk'; E[id].anims.fuga = 'fuga'; E[id].fonteMov = MOV[id]; }

  const def = (id, extra) => Object.assign({ spr: E[id].sprite, name: E[id].nome, h: E[id].h }, extra || {});
  V.NPCS_EXTRA = V.NPCS_EXTRA || {};
  for (const id in E) if (!V.NPCS_EXTRA['el_' + id]) V.NPCS_EXTRA['el_' + id] = def(id);

  V.elenco = {
    ids: () => Object.keys(E),
    novos: () => Object.keys(E).filter((id) => E[id].novo),
    npc(id, extra) {
      if (!E[id]) return null;
      const chave = 'el_' + id + (extra && extra.chave ? '_' + extra.chave : '');
      const d = def(id, extra); delete d.chave;
      if (d.esc) d.h = Math.round(E[id].h * d.esc);
      (V.NPCS || V.NPCS_EXTRA)[chave] = d; V.NPCS_EXTRA[chave] = d;
      return chave;
    },
    // animações carregadas de fato (para conferência)
    anims: (id) => (E[id] && V.art && V.art.animsDe ? V.art.animsDe(E[id].sprite) : []),
  };
})(window.V);
