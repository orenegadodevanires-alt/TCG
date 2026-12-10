window.V = window.V || {};
// Líderes dos clãs (pedido do autor, 13/11). Folhas do autor: tools/lideres.py → data/lideres_atlas.js.
//   - Ludo Fozag, Vex Boamek, Rokan Koani e Drakar Onsep (os quatro Generais da Ordem dos Sicários), Okoda Vanires
//     (o Rei, Controlador da Ordem) e Bento Vanberk (Grão-Liturgista, que cuida do selo com o clero).
//   - Rotina: cada um está na sua fortaleza ou na Sede da Ordem, conforme a hora (V.LIDERES[..].postos).
//     De 12h às 13h os seis estão juntos no Salão do Conselho. Enquanto a Missão I (N88, N89) estiver ativa,
//     ninguém está na Ordem: estão "em conselho no castelo".
//   - Missões:
//     - na fortaleza: 5 por líder; 10 para o Rei, no palácio;
//     - na Ordem: 5 de cada General e 5 do Rei, 25 no total, diferentes das da fortaleza;
//     - cada uma só abre depois da anterior (a entrega abre a próxima) e dá um item especial da alta cúpula;
//     - as da Ordem dão respeito extra.
//   - Família Fozag: Zero chama Ludo de pai e Ludo o chama de filho. Blade, na fortaleza, chama Zero de irmão
//     e conversa com Ludo pelos salões. Zero não entende o que é para eles. O jogador entende um pouco.
// Cânone (docs/CANONE_EXPANSAO.md §3):
//   - os 4 Generais distribuem missões por rank (D a X) e aprovam acessos; o Rei é Controlador da Ordem;
//   - Regras de Ouro e "Dentro da Ordem, o passado não existe";
//   - Sala dos Sicários com mapas, quadros de missão, relíquias seladas e o emblema dos clãs no chão.
// Decisão do autor (13/11): Ludo aparece em cena (antes só em documentos) e Blade trata Zero como irmão na
// fortaleza. Os encontros continuam vigiados (os guardas comentam). Nada revela o que Zero é.
(function (V) {
  'use strict';
  const R = V.ROOMS, grid = V.gradeSala, fill = V.preenche;
  if (!R || !grid) return;
  const L = (...t) => t, Z = (text) => ({ who: 'Zero', text });
  const mk = (w) => { const g = grid(w, 12); fill(g, 0, 10, w - 1, 11, 1); fill(g, 0, 0, w - 1, 2, 1); fill(g, 0, 0, 0, 11, 1); fill(g, w - 1, 0, w - 1, 11, 1); return g; };
  const movel = (peca, tx, h, extra) => Object.assign({ type: 'movel', peca, tx, ty: 10, h }, extra || {});
  const ponto = (id, tx, label, linhas, extra) => Object.assign({ type: 'ponto', id, tx, ty: 10, label, linhas }, extra || {});
  V.NPCS = V.NPCS || {};
  const npc = (id, spr, name, h, extra) => { V.NPCS[id] = Object.assign({ spr, name, h: h || 130 }, extra || {}); };

  // ====================================================================================================
  // os líderes, os sprites e a agenda
  // ====================================================================================================
  npc('lider_ludo', 'lider_ludo', 'General Ludo Fozag'); npc('lider_vex', 'lider_vex', 'General Vex Boamek');
  npc('lider_rokan', 'lider_rokan', 'General Rokan Koani'); npc('lider_drakar', 'lider_drakar', 'General Drakar Onsep');
  npc('lider_okoda', 'lider_okoda', 'Rei Okoda Vanires'); npc('lider_bento', 'lider_bento', 'Grão-Liturgista Bento Vanberk');
  V.NPCS.fz_blade = Object.assign({}, V.NPCS.blade_jovem || { actor: 'blade', h: 62 }, { name: 'Blade', ah: 92 });
  // postos: [sala, tx, hora de início, hora de fim, opções]; quem não está em posto nenhum está "fora"
  const ORDEM = 'or_conselho';
  // sentado: no trono, à mesa de trabalho (o trono fica atrás, a mesa na frente; src/lideres.js monta a cena)
  const SENTA = (falas, sobe) => ({ falas, sentado: true, sobe: sobe || 36, face: 1 });
  V.LIDERES = {
    ludo: { npc: 'lider_ludo', cla: 'fozag', postos: [[ORDEM, 28, 9, 13, { face: 1 }], ['fz_gabinete', 16, 14, 18, SENTA('ludo_casa')], ['fz_salao', 50, 18, 23, { falas: 'ludo_casa', face: 1 }]], fora: 'O General está no Laboratório. Ninguém entra lá sem ser chamado.' },
    vex: { npc: 'lider_vex', cla: 'boamek', postos: [['bm_forja', 23, 6, 11, { falas: 'vex_casa', face: -1 }], [ORDEM, 31, 11, 15, { face: 1 }], ['bm_salao', 38, 15, 21, { falas: 'vex_casa', face: -1 }]], fora: 'O General Vex está no Coliseu, julgando os Gatunos.' },
    rokan: { npc: 'lider_rokan', cla: 'koani', postos: [[ORDEM, 34, 12, 17, { face: 1 }], ['ko_salao', 30, 20, 26, SENTA('rokan_casa', 34)]], fora: 'O General está fora. O General está sempre fora.' },
    drakar: { npc: 'lider_drakar', cla: 'onsep', postos: [['on_salao', 28, 5, 10, SENTA('drakar_casa', 30)], [ORDEM, 38, 10, 14, { face: -1 }], ['on_salao', 28, 17, 21, SENTA('drakar_casa', 30)]], fora: '...' },
    okoda: { npc: 'lider_okoda', cla: 'vanires', postos: [['cv_salao', 44, 8, 12, SENTA('okoda_casa', 38)], [ORDEM, 41, 12, 15, { face: -1 }], ['cv_jardim', 42, 16, 19, { falas: 'okoda_casa', face: -1 }], ['cv_salao', 44, 19, 21, SENTA('okoda_casa', 38)]], fora: 'O Rei está nos aposentos reais.' },
    bento: { npc: 'lider_bento', cla: 'vanberk', postos: [['vf_catedral', 57, 4, 8, { falas: 'bento_casa', face: -1 }], [ORDEM, 44, 12, 14, { falas: 'bento_ordem', face: -1 }], ['vf_catedral', 57, 17, 21, { falas: 'bento_casa', face: -1 }]], fora: 'O Grão-Liturgista está em oração no centro da Biblioteca dos Círculos.' },
    // o fluxo do reino: o Cavaleiro Real leva os despachos do Rei à Ordem e traz os relatórios de volta
    cavaleiro: { npc: 'cv_cavaleiro_desp', postos: [['cv_salao', 49, 9, 11, { falas: 'cv_cavaleiro_desp', face: -1 }], [ORDEM, 24, 12, 13, { falas: 'cv_cavaleiro_desp', face: 1 }], ['cv_salao', 49, 15, 17, { falas: 'cv_cavaleiro_desp', face: -1 }]] },
  };
  V.NPCS.cv_cavaleiro_desp = { spr: 'cavaleiro', name: 'Cavaleiro Real Theobald', h: 112, filtro: 'sepia(0.35) saturate(1.3) brightness(1.05)' };
  // tronos e mesas de trabalho (sempre lá: sem o líder, a cadeira vazia e os papéis esperando)
  const posto = (sala, trono, mesa, tx, hT, hM, extra) => { if (!R[sala]) return; if (trono) R[sala].entities.push(movel(trono, tx - 0.4, hT, Object.assign({ id: 'trono_' + sala }, extra || {}))); R[sala].entities.push(movel(mesa, tx + 1.3, hM, { id: 'mesa_' + sala, frente: true })); };
  posto('ko_salao', null, 'mobilia_mesa_mapa_02', 30, 0, 72);
  posto('on_salao', null, 'mobilia_mesa_mapa_05', 28, 0, 70);
  posto('cv_salao', 'mobilia_trono_08', 'mobilia_escrivaninha_08', 44, 170, 76);
  for (const k of ['ko_salao', 'on_salao', 'cv_salao', 'fz_gabinete', 'or_conselho', 'cv_trono']) if (R[k]) R[k].semFrente = true;
  if (R.cv_salao) R.cv_salao.entities.push(ponto('cv_arquivo_real', 52, 'Examinar as caixas de documentos', ['Caixas de madeira com o selo da Ordem dos Sicários: os relatórios das missões, voltando para o Rei.',
    'Umas têm um carimbo vermelho: ARQUIVAR. Outras, um carimbo dourado: SEGUE. As que seguem viram despachos novos e voltam para a Ordem pela mão de um Cavaleiro Real.',
    'É assim que o reino anda: o Rei manda, a Ordem executa, o relatório volta, o Rei decide o que se guarda e o que se faz de novo.']), movel('mobilia_caixa_03', 52, 50), movel('mobilia_caixa_04', 54, 44));
  for (const k in V.LIDERES) for (const p of V.LIDERES[k].postos) if (p[0] === ORDEM && !(p[4] && p[4].falas)) p[4] = Object.assign(p[4] || {}, { falas: k + '_ordem' });
  // Blade na fortaleza (a partir da transferência para a formação da Fortaleza, ROT 97), na hora da ceia
  V.BLADE_CASA = { sala: 'fz_salao', tx: 58, h: [18, 23], passo: 97 };

  // Gabinete do General, na Casa Fozag (porta no fundo do Salão Nobre)
  if (R.fz_salao) {
    const gb = R.fz_gabinete = { id: 'fz_gabinete', name: 'Gabinete do General Fozag (Fortaleza)', scenario: 68, w: 34, h: 12, grid: mk(34), theme: 'interior', tileset: 'stone', tiles: 'mansao', noProps: true, wind: 0, dark: 0.2, safe: true, audio: 'interiores', semFrente: true,
      fortaleza: { cla: 'fozag', nome: 'Casa Fozag', hub: false }, conversas: 'fozag', spawns: { de_fora: { tx: 3, ty: 10, face: 1 }, inicio: { tx: 3, ty: 10, face: 1 } }, entities: [] };
    gb.entities.push({ type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'fz_salao', spawn: 'de_gabinete', label: 'Sair' },
      movel('mobilia_estante_05', 6, 130), movel('mobilia_tapecaria_06', 10, 200, { sobe: 1 }), movel('mobilia_trono_05', 15.6, 170, { id: 'trono_fz_gabinete' }), movel('mobilia_escrivaninha_02', 17.2, 76, { id: 'mesa_fz_gabinete', frente: true }),
      movel('mobilia_estante_rolos_01', 24, 130), movel('mobilia_armadura_07', 29, 140), { type: 'castical', id: 'gb_cs1', tx: 21, ty: 10, sobe: 2.3, peca: 'castical_duplo' },
      ponto('gb_relatorios', 24, 'Examinar as estantes de rolos', ['Rolos lacrados com a serpente Fozag, em ordem de data. Os mais recentes estão por cima.', 'Um deles tem só um número na etiqueta, sem nome: "0". Está amarrado com fita preta, como o alfinete do mapa dos Koani.'], { faz: { flag: 'ovo_rolo_zero' } }));
    R.fz_salao.entities.push({ type: 'predio', id: 'pf_fz_gabinete', tx: 70, ty: 10, to: 'fz_gabinete', spawn: 'de_fora', label: 'Gabinete do General', fachada: 'mobilia_porta_25', alt: 170 });
    R.fz_salao.spawns.de_gabinete = { tx: 70, ty: 10, face: -1 };
    if (V.OVOS) V.OVOS.push('ovo_rolo_zero');
  }

  // ====================================================================================================
  // Sede da Ordem: Salão do Conselho dos Generais (ala nova; o átrio da Missão I não muda)
  // ====================================================================================================
  const s = R[ORDEM] = { id: ORDEM, name: 'Ordem dos Sicários: Salão do Conselho', scenario: 69, w: 72, h: 12, grid: mk(72), theme: 'interior', tileset: 'stone', tiles: 'sede_ordem', noProps: true,
    wind: 0, dark: 0.18, safe: true, audio: 'ordem_sicarios', bg: 'masmorra_arcos', selo: true, semFrente: true, conversas: 'ordem', spawns: { inicio: { tx: 3, ty: 10, face: 1 }, de_fora: { tx: 3, ty: 10, face: 1 } }, entities: [] };
  V.NPCS.or_mascarado = { spr: 'recruta', filtro: 'brightness(0.4) contrast(1.35) saturate(0.4)', name: 'Sicário Mascarado', h: 100 };
  V.NPCS.or_escriba = { spr: 'herbalista', filtro: 'saturate(0.3) brightness(0.8)', name: 'Escriba do Conselho', h: 96 };
  s.entities.push({ type: 'exit', tx: 0, ty: 9, w: 1, h: 3, to: 'vf_alto', spawn: 'de_conselho', label: 'Sair: Bairro Alto' },
    movel('mobilia_tapecaria_04', 12, 210, { sobe: 1 }), movel('mobilia_tapecaria_04', 64, 210, { sobe: 1 }), movel('mobilia_lustre_04', 24, 110, { sobe: 5 }), movel('mobilia_lustre_04', 48, 110, { sobe: 5 }),
    movel('mobilia_mesa_mapa_07', 31, 78, { id: 'or_mesa1', frente: true }), movel('mobilia_mesa_mapa_06', 36, 78, { id: 'or_mesa2', frente: true }), movel('mobilia_mesa_mapa_07', 41, 78, { id: 'or_mesa3', frente: true }),
    movel('mobilia_escrivaninha_09', 50, 80), movel('mobilia_mesa_mapa_04', 56, 74), movel('mobilia_relicario_08', 8, 130), movel('mobilia_relicario_09', 68, 130), movel('mobilia_armadura_08', 16, 140), movel('mobilia_armadura_08', 56, 140),
    { type: 'estandarte', id: 'or_es1', tx: 20, ty: 10, sobe: 2, h: 96, peca: 'estandarte_torre' }, { type: 'estandarte', id: 'or_es2', tx: 52, ty: 10, sobe: 2, h: 96, peca: 'estandarte_leao' },
    { type: 'castical', id: 'or_cs1', tx: 4, ty: 10, sobe: 2.3, peca: 'castical_tres' }, { type: 'castical', id: 'or_cs2', tx: 68, ty: 10, sobe: 2.3, peca: 'castical_tres' },
    { type: 'pessoa', id: 'or_mascara1', npc: 'or_mascarado', tx: 6, ty: 10, face: 1, falas: 'or_mascarado' }, { type: 'pessoa', id: 'or_mascara2', npc: 'or_mascarado', tx: 66, ty: 10, face: -1, falas: 'or_mascarado' },
    { type: 'pessoa', id: 'or_escriba', npc: 'or_escriba', tx: 12, ty: 10, face: 1, falas: 'or_escriba' },
    ponto('or_mesa', 50, 'Examinar os despachos', ['Pilhas de despachos com o selo dourado do Rei, trazidos por um Cavaleiro Real. Cada um vira missão no quadro, com o carimbo de um General.',
      'Os Sicários dividem as tarefas e os soldados executam. Os relatórios voltam lacrados com o selo da Ordem, e o Cavaleiro leva de volta ao castelo.']),
    ponto('or_emblema', 20, 'Examinar o emblema no chão', ['No meio do salão, embutido no piso de pedra negra, um emblema enorme: os brasões de todos os clãs num círculo, ligados por uma corrente de prata.',
      'Fozag, Koani, Onsep, Boamek, Vanberk, Aron, Vanires. Há um espaço no círculo onde a pedra foi trocada por outra, mais nova, sem brasão nenhum.']),
    ponto('or_quadro', 24, 'Ler o quadro de missões', ['Um quadro de madeira com missões presas por pregos, separadas por rank:', 'D: escolta e patrulha. C: caça. B: investigação. A: guerra. S: selo. X: só com a assinatura do Monarca.',
      'Cada pedido tem um carimbo de General. Nenhum vale sem.']),
    ponto('or_reliquias', 8, 'Examinar as relíquias seladas', ['Atrás de um vidro com runas, lâminas quebradas, máscaras rachadas e um pedaço de corrente negra.', 'A placa: "Relíquias seladas. Regra de Ouro: jamais tocar num artefato sem permissão."']),
    ponto('or_regras', 60, 'Ler as Regras de Ouro', ['Gravadas na pedra, em letra de mil anos:', '"Nunca revelar informações internas a civis. Nunca abandonar um companheiro. Nunca trair a Ordem. Nunca negociar com o Lord das Trevas. Jamais tocar num artefato sem permissão."',
      'E embaixo, maior: "DENTRO DA ORDEM, O PASSADO NÃO EXISTE."']));
  if (R.vf_alto) {
    R.vf_alto.entities.push({ type: 'predio', id: 'pv_conselho', tx: 88, ty: 10, to: ORDEM, spawn: 'de_fora', label: 'Ordem dos Sicários: Salão do Conselho', fachada: 'fachada_gotica_01', alt: 300 });
    R.vf_alto.spawns.de_conselho = { tx: 88, ty: 10, face: 1 };
  }
  if (V.CENARIOS && !V.CENARIOS.some((c) => c.n === 69)) V.CENARIOS.push({ n: 69, title: 'Ordem dos Sicários: Salão do Conselho', passo: 137 });

  // ====================================================================================================
  // itens especiais da alta cúpula (os ícones vêm de data/lideres_icones.js, pela cor do clã)
  // ====================================================================================================
  const GRAU = { rara: 4.5, especial: 7, lendaria: 12 };
  const STAT = { cabeca: (n) => ({ def: Math.round(n * 0.45), vida: Math.round(n * 1.1), dano: Math.round(n * 0.12) }), torso: (n) => ({ def: Math.round(n * 0.7), vida: Math.round(n * 1.6) }),
    pernas: (n) => ({ def: Math.round(n * 0.45), vida: Math.round(n * 0.9), vel: 2 }), maos: (n) => ({ dano: Math.round(n * 0.3), def: Math.round(n * 0.2), certeiro: 1 }),
    anel: (n) => ({ dano: Math.round(n * 0.32), vida: Math.round(n * 0.5), certeiro: 2 }), amuleto: (n) => ({ vida: Math.round(n * 1.1), dano: Math.round(n * 0.22) }), botas: (n) => ({ vel: 4, def: Math.round(n * 0.3) }) };
  V.ITENS_LIDERES = [];
  const item = (id, nome, slot, grau, nivel, cla, desc) => {
    const at = STAT[slot](nivel * (grau === 'lendaria' ? 1.25 : grau === 'especial' ? 1.1 : 1));
    V.ITEMS[id] = { name: nome, type: 'equip', slot, grau, nivel, at, cor: '#999', desc, unico: true, valor: Math.round((3 + nivel * 2) * GRAU[grau]), preco: Math.round((3 + nivel * 2) * GRAU[grau] * 3), cla };
    V.ITENS_LIDERES.push(id); return id;
  };

  // ====================================================================================================
  // missões em cadeia (cada entrega abre a próxima)
  // ====================================================================================================
  // m = { id, titulo, desc, obj: {mat}|{matou, n, alvoTxt}|{examinar}|{falar}|{visitar}, premio: [itemId...], pedido: [...], fim: [...] }
  const M = (id, titulo, desc, objetivos, recompensa) => ({ id, titulo, obrig: false, entre: [1, 999], desc, objetivos, recompensa });
  const nm = (m) => Object.keys(m).map((k) => m[k] + ' ' + ((V.MATS && V.MATS[k]) ? V.MATS[k].name : k)).join(' e ');
  const ordemDe = {};
  // cadeia: chave de falas, quem entrega, lista de missões, histórias de abertura (uma vez), falas de sempre
  const cadeia = (chave, quem, lista, abertura, sempre, opts) => {
    opts = opts || {};
    const F = [];
    lista.forEach((m, i) => {
      const obj = []; let cond = null;
      if (m.obj.mat) { obj.push({ id: 'entrega', tipo: 'entregar', texto: 'Levar ' + nm(m.obj.mat) + ' a ' + quem }); cond = { mat: m.obj.mat }; }
      else {
        const o = m.obj;
        if (o.matou) obj.push({ id: 'feito', tipo: 'matou', texto: o.texto, alvo: o.matou instanceof RegExp || Array.isArray(o.matou) ? o.matou : o.matou, n: o.n || 1 });
        if (o.examinar) obj.push({ id: 'feito', tipo: 'examinar', texto: o.texto, alvo: o.examinar });
        if (o.falar) obj.push({ id: 'feito', tipo: 'falar', texto: o.texto, alvo: o.falar });
        if (o.visitar) obj.push({ id: 'feito', tipo: 'entregar', texto: o.texto, se: { flag: 'esteve_' + o.visitar } });
        obj.push({ id: 'entrega', tipo: 'entregar', texto: 'Voltar a ' + quem });
        cond = { obj: [m.id, 'feito'] };
      }
      const rec = [].concat((m.premio || []).map((p) => ({ da: p })), [{ ouro: m.ouro || 300 }, { xp: m.xp || 1500 }], opts.respeito ? [{ respeito: opts.respeito }] : [], m.extra || []);
      V.MISSOES[m.id] = M(m.id, m.titulo, m.desc, obj, rec);
      ordemDe[m.id] = { chave, i, lista: lista.map((x) => x.id) };
      const fimL = opts.respeito ? m.fim.concat(['O relatório segue lacrado para o Rei, pela mão de um Cavaleiro Real.']) : m.fim;
      F.push({ i, tipo: 'fim', r: { se: Object.assign({ missao: m.id, estado: 'ativa' }, cond), linhas: L(...fimL), faz: [].concat(m.obj.mat ? [{ tiraMat: m.obj.mat }] : [], [{ obj: [m.id, 'entrega'] }]) } });
      F.push({ i, tipo: 'lembra', r: { se: { missao: m.id, estado: 'ativa' }, linhas: L(...(m.lembra || ['Ainda não. ' + m.desc])) } });
      F.push({ i, tipo: 'pede', r: { se: Object.assign({ missao: m.id, estado: 'nova' }, i ? { feito: undefined } : {}), antes: i ? lista[i - 1].id : null, linhas: L(...m.pedido), faz: { inicia: m.id } } });
    });
    const out = [];
    for (const a of abertura) out.push({ uma: true, linhas: a });
    for (const t of ['fim', 'lembra']) for (const f of F) if (f.tipo === t) out.push(f.r);
    for (const f of F) if (f.tipo === 'pede') { const r = f.r; if (f.antes) r.se = [Object.assign({}, r.se, { missao: f.antes, estado: 'feita' })].map((x) => x); delete r.se.feito; out.push(Object.assign(r, f.antes ? { se: { missao: f.r.se.missao || f.antes, estado: 'feita' } } : {})); }
    // a próxima só abre depois da anterior: a condição "nova" da própria e "feita" da anterior juntas
    const pedidos = out.filter((r) => r.faz && r.faz.inicia);
    pedidos.forEach((r) => { const id = r.faz.inicia, k = lista.findIndex((x) => x.id === id); r.se = k > 0 ? { missao: id, estado: 'nova', depois: lista[k - 1].id } : { missao: id, estado: 'nova' }; });
    out.push({ linhas: sempre });
    V.FALAS[chave] = (V.FALAS[chave] || []).concat(out);
  };

  // ---------------------------------------------------------------------------------------------------
  // LUDO FOZAG
  // ---------------------------------------------------------------------------------------------------
  const ludoAbre = [
    L(Z('Pai.'), 'Filho.', 'Você cresceu. Os relatórios diziam que tinha crescido, mas relatório não tem altura.', Z('O senhor lê os relatórios sobre mim?'), 'Leio todos. Eu escrevo alguns.'),
    L('Sente-se. Não, fique de pé. Quero ver como você fica parado.', '...', 'Bom. O peso no pé de trás, os ombros soltos. Ninguém te ensinou isso. Você copiou de alguém.', Z('Do Rayden, eu acho.'), 'Acha. Hm.'),
    L('Sabe por que a nossa máscara é partida ao meio, filho?', Z('Porque somos fortes?'), 'Porque ninguém vê as duas metades ao mesmo tempo. Lembre disso quando alguém disser que te conhece.'),
  ];
  cadeia('ludo_casa', 'Ludo Fozag', [
    { id: 'LF1', titulo: 'O Que Tem Valor', desc: 'Levar 3 Núcleos Rachados, do Subsolo Queimado, ao General Ludo no Salão Nobre.', obj: { mat: { nucleo_rachado: 3 } },
      premio: [item('eq_luvas_bisturi', 'Luvas do Bisturi', 'maos', 'especial', 18, 'fozag', 'Couro fino, costura de cirurgião. Ludo usava parecidas quando era jovem. Não diz para quê.')],
      pedido: ['Tenho um teste para você. Não é de espada.', 'No Subsolo Queimado, na Rota do Leste, as criaturas têm um núcleo que ainda pulsa. Traga três. Quero ver se você reconhece o que tem valor.'],
      fim: ['Três. Intactos. Você escolheu os que pulsavam mais forte.', '...', 'Ninguém te disse qual escolher, filho. Isso é o que me interessa.', 'Use estas luvas. Mãos boas merecem couro bom.'] },
    { id: 'LF2', titulo: 'O Que os Koani Olham', desc: 'Ver o mapa no Salão das Sombras da Fortaleza Koani e contar ao General Ludo.', obj: { examinar: 'ko_mapa', texto: 'Ver o mapa dos Koani' },
      premio: [item('eq_anel_serpente', 'Anel da Serpente de Prata', 'anel', 'especial', 19, 'fozag', 'Uma serpente de prata que morde a própria cauda. Por dentro, uma linha escarlate.')],
      pedido: ['Os Koani olham para o Sul de novo. Quero saber o quê.', 'Entre na casa deles. Eles vão deixar: você é uma criança. Olhe o mapa do salão e volte.', Z('Isso é espionar, pai.'), 'Isso é visitar. Espionar é o que eles fazem.'],
      fim: ['Um alfinete no deserto, com fita preta. Sozinho.', '...', 'Bom. Muito bom. Não conte a mais ninguém. Nem ao seu irmão.', 'O anel é seu. A serpente não larga o que morde.'] },
    { id: 'LF3', titulo: 'Copiar', desc: 'Derrubar 12 criaturas do Fosso Corrompido (Torre de Caça) e voltar ao General Ludo.', obj: { matou: /^tc6_/, n: 12, texto: 'Derrubar 12 criaturas do Fosso Corrompido' },
      premio: [item('eq_capuz_escarlate', 'Capuz de Prata Escarlate', 'cabeca', 'lendaria', 22, 'fozag', 'A aura de Ludo é prata escarlate. Este capuz tem a mesma cor. Coincidência, diz o alfaiate.')],
      pedido: ['O Fosso Corrompido, na Torre de Caça. Doze criaturas.', 'Não quero que você vença. Quero que você apanhe o bastante para aprender o golpe delas.', Z('E se eu não aprender?'), 'Você vai aprender. Você sempre aprende.'],
      fim: ['Você voltou com um golpe que não tinha quando saiu. Eu vi na sua guarda.', Z('Eu nem percebi.'), 'Eu sei. É assim que funciona em você.', 'O capuz. Use quando sair de casa.'] },
    { id: 'LF4', titulo: 'Recado ao Irmão', desc: 'Falar com Blade no Salão Nobre (à noite) e voltar ao General Ludo.', obj: { falar: 'fz_blade', texto: 'Dar o recado do pai a Blade' },
      premio: [item('eq_couraca_sombras', 'Couraça das Sombras Esquecidas', 'torso', 'lendaria', 23, 'fozag', 'Preta e carmesim. A Fortaleza das Sombras Esquecidas forja uma por geração.')],
      pedido: ['Diga ao seu irmão que a lâmina esquerda dele está lenta. Meio passo.', Z('Por que o senhor mesmo não diz?'), 'Porque de mim ele ouve como ordem. De você, como conselho. Eu preciso que ele ouça como conselho.'],
      lembra: ['Blade fica no Salão Nobre na hora da ceia. Diga a ele o que eu disse. Do seu jeito.'],
      fim: ['Ele riu? Bom. Quando ri, ele presta atenção.', 'Vocês dois... cuidem um do outro. Não é um pedido sentimental. É estratégia.', 'A couraça é sua. Foi feita para o herdeiro. O herdeiro tem outra.'] },
    { id: 'LF5', titulo: 'Volte Inteiro', desc: 'Derrubar A Raiz Necrótica, no Coração da Torre, e voltar ao General Ludo.', obj: { matou: 'tc7_chefe', texto: 'Derrubar A Raiz Necrótica' },
      premio: ['katana_carmesim_real', item('eq_medalhao_mascara', 'Medalhão da Máscara Partida', 'amuleto', 'lendaria', 25, 'fozag', 'As duas metades da máscara Fozag, em ouro escuro, separadas por um fio. Quem usa é da Casa.')], ouro: 900, xp: 4000,
      pedido: ['No Coração da Torre de Caça mora uma coisa chamada A Raiz Necrótica. Ela não devia existir.', 'Derrube. E volte inteiro, filho. É a única ordem que importa.', Z('O senhor se preocupa comigo?'), '...Eu me preocupo com o que é meu.'],
      fim: ['Inteiro. Dois arranhões. Um deles você deixou acontecer de propósito, para ver o golpe.', Z('Como o senhor sabe?'), 'Porque eu teria feito o mesmo.', 'A katana carmesim e o medalhão da Casa. Você é um Fozag, Zero. Nunca deixe ninguém dizer o contrário. Nem você.'] },
  ], ludoAbre, L('Vá treinar, filho. O dia é curto para quem quer ser forte.', 'Sua mãe... Agnes pergunta de você. Responda as cartas dela.', 'Não se demore no Laboratório. Lá não é lugar de criança. Nem de pai.'));
  cadeia('ludo_ordem', 'Ludo Fozag', [
    { id: 'LO1', titulo: 'Rank C: A Runa do Esgoto', desc: 'Investigar os Esgotos de Valfendra (runa escrita fora do templo) e relatar ao General Fozag, na Ordem.', obj: { visitar: 'vf_esgoto', texto: 'Ir aos Esgotos de Valfendra' },
      premio: [item('eq_botas_ordem', 'Botas da Infantaria Mascarada', 'botas', 'especial', 20, 'fozag', 'Sola de couro duplo, sem barulho. A Infantaria Mascarada não anda: aparece.')],
      pedido: ['Aqui eu não sou seu pai. Aqui sou o General Fozag. Dentro da Ordem, o passado não existe.', 'Rank C. Alguém escreveu runa fora do templo, nos esgotos. Vá, veja, volte. Não toque em nada.'],
      fim: ['Relatório aceito. Você não tocou em nada?', Z('Em nada, General.'), 'Hm. Pela primeira vez acredito em alguém nesta sala.'] },
    { id: 'LO2', titulo: 'Rank B: As Correntes Perdidas', desc: 'Levar 6 Elos de Corrente Velha, da Masmorra das Correntes, ao General Fozag.', obj: { mat: { corrente_velha: 6 } },
      premio: [item('eq_calcas_carcereiro', 'Calças do Carcereiro', 'pernas', 'especial', 21, 'fozag', 'Couro negro com placas finas nas coxas. Um carcereiro precisa durar mais que os presos.')],
      pedido: ['Rank B. As correntes da Masmorra do Leste são de um modelo antigo da Ordem.', 'Quero saber quem as perdeu. Traga seis elos.'],
      fim: ['Modelo de sessenta anos atrás. Da época em que a Ordem tinha prisões fora da capital.', 'Isso não está em arquivo nenhum. Agora está no meu.'] },
    { id: 'LO3', titulo: 'Rank A: A Fera do Topo', desc: 'Derrubar A Fera do Topo, no fim da Rota do Leste, e relatar ao General Fozag.', obj: { matou: 're_a4_chefe', texto: 'Derrubar A Fera do Topo' },
      premio: [item('eq_anel_general', 'Anel do General Fozag', 'anel', 'lendaria', 23, 'fozag', 'O anel de rank A da Ordem, com a serpente Fozag. Carimba missão.')],
      pedido: ['Rank A. Uma fera no fundo da rota do Leste matou dois caçadores da Guilda.', 'A Guilda não pede ajuda à Ordem. Por isso vamos ajudar sem que peçam.'],
      fim: ['A Guilda vai dizer que foi ela. Deixe. A Ordem não precisa de crédito: precisa de ordem.'] },
    { id: 'LO4', titulo: 'Rank S: O Coração da Torre', desc: 'Chegar ao Coração da Torre de Caça e relatar ao General Fozag.', obj: { visitar: 'tc_r7', texto: 'Chegar ao Coração da Torre' },
      premio: [item('eq_manto_conselheiro', 'Manto do Conselheiro Real', 'torso', 'lendaria', 26, 'fozag', 'Ludo é também Conselheiro Real. Este manto é a cópia do dele, um palmo mais curto.')],
      pedido: ['Rank S. A Torre de Caça tem um coração. Quero saber se ainda bate.', 'Vá até o fundo. O Capitão leva você até onde ele vai. Depois, é você.'],
      fim: ['Ainda bate. Eu sabia.', 'Ninguém nesta sala vai ouvir isso de mim. Nem você ouviu.'] },
    { id: 'LO5', titulo: 'Rank X: O Colosso do Fosso', desc: 'Derrubar o Colosso do Fosso (Torre de Caça) com a autorização do Monarca, e relatar ao General Fozag.', obj: { matou: 'tc6_chefe', texto: 'Derrubar o Colosso do Fosso' },
      premio: [item('eq_mascara_general', 'Máscara do General', 'cabeca', 'lendaria', 27, 'fozag', 'Uma máscara de Sicário com a serpente Fozag gravada. A Máscara dos Sicários esconde a aura de quem usa.')], ouro: 900, xp: 4200,
      pedido: ['Rank X. Só com a assinatura do Monarca. Já tenho.', 'O Colosso do Fosso. A Ordem quer ele caído antes do Torneio.', 'Não estou pedindo como General, filho. Estou pedindo como General.'],
      fim: ['Rank X cumprido por um menino que ainda não é Sicário. Os outros Generais vão ter que engolir.', 'A máscara. Não use dentro da Ordem: aqui todo mundo já sabe quem você é.'] },
  ], [L('General Fozag. Dentro destas paredes, é assim que você me chama.', Z('Sim, General.'), 'Bom. Lá fora, de novo, é pai. Não misture.')], L('Não me chame de pai aqui dentro.', 'O Conselho começa ao meio-dia. Não se atrase para ver.', 'Rank por rank, filho. Assim se sobe sem cair.'), { respeito: 4 });

  // ---------------------------------------------------------------------------------------------------
  // VEX BOAMEK
  // ---------------------------------------------------------------------------------------------------
  cadeia('vex_casa', 'Vex Boamek', [
    { id: 'XF1', titulo: 'Martelo e Bigorna', desc: 'Levar 4 Garras do Paredão ao General Vex, na Fortaleza Boamek.', obj: { mat: { garra_paredao: 4 } },
      premio: [item('eq_braceletes_forja', 'Braceletes da Forja Viva', 'maos', 'especial', 18, 'boamek', 'Ferro quente na pele. Quem aguenta usar, aguenta bater.')],
      pedido: ['O filho do Ludo. Na minha forja.', 'Aqui não importa de que Casa você é. Importa se você aguenta o calor.', 'Traga quatro Garras do Paredão. Vou fazer ganchos para a Infantaria Pesada.'],
      fim: ['Garras boas. Você escolheu as curvas certas.', 'Toma. Na minha fortaleza, quem trabalha come e veste.'] },
    { id: 'XF2', titulo: 'Os Gatunos', desc: 'Derrubar 10 criaturas da Floresta Seca (Rota do Oeste) e voltar ao General Vex.', obj: { matou: /^rw_a2_m/, n: 10, texto: 'Derrubar 10 criaturas da Floresta Seca' },
      premio: [item('eq_calcas_gatuno', 'Calças do Gatuno Campeão', 'pernas', 'especial', 19, 'boamek', 'As calças que os Gatunos vencedores ganham no fim do ano. Vermelho-escuro e cinza.')],
      pedido: ['Os Boamek formam os Gatunos que viram Sicários.', 'Quero ver se você caça como um. Dez criaturas da Floresta Seca. Sem pressa e sem medo.'],
      fim: ['Dez. E você não se escondeu atrás de árvore nenhuma.', 'Se fosse meu Gatuno, eu já te botava na arena.'] },
    { id: 'XF3', titulo: 'O Metal que Canta', desc: 'Levar 3 Chifres do Topo e 3 Cristais da Toca ao General Vex.', obj: { mat: { chifre_topo: 3, cristal_toca: 3 } },
      premio: ['arco_de_chifres_rubros'],
      pedido: ['Na Era da Forja, um Boamek achou o Valkirion. Metal que canta.', 'Eu quero ver se chifre e cristal cantam juntos. Três e três.'],
      fim: ['Cantaram. Baixo, mas cantaram.', 'O arco é seu. Corda de nervo, chifre na alma.'] },
    { id: 'XF4', titulo: 'A Porta Quente', desc: 'Examinar a porta trancada de Varann, na ala das famílias, levar 4 Cinzas Vivas e voltar ao General Vex.', obj: { mat: { cinza_viva: 4 } },
      premio: [item('eq_amuleto_fogo_alma', 'Amuleto do Fogo da Alma', 'amuleto', 'lendaria', 22, 'boamek', 'Uma brasa presa em vidro grosso. Nunca apagou. Era do Varann.')],
      pedido: ['Meu irmão Varann quis dominar o Fogo da Alma. O fogo ganhou.', 'A porta dele ainda esquenta. A Kira acha que ele ainda está lá dentro, de algum jeito.', 'Traga quatro cinzas vivas. Quero ver se o fogo dele reconhece o fogo do subsolo.'],
      fim: ['A porta esfriou quando a cinza chegou perto. Pela primeira vez em anos.', '...', 'Fique com o amuleto dele. Ele ia gostar de alguém que não tem medo de fogo.'] },
    { id: 'XF5', titulo: 'Coração de Ferro', desc: 'Derrubar o Colosso do Fosso (Torre de Caça) e voltar ao General Vex.', obj: { matou: 'tc6_chefe', texto: 'Derrubar o Colosso do Fosso' },
      premio: [item('eq_manoplas_solkar', 'Manoplas de Solkar', 'maos', 'lendaria', 25, 'boamek', 'Forjadas com a última lasca do martelo Solkar. Bater com elas faz a bigorna sagrada responder.')], ouro: 800, xp: 4000,
      pedido: ['Quero ver se você é Boamek por dentro. O Colosso do Fosso.', 'Força sem disciplina é selvageria. Disciplina sem coragem é covardia.'],
      fim: ['A vitória só existe se o Reino permanecer.', 'Você recitou o Juramento sem eu pedir. Ninguém de fora faz isso.', 'As manoplas. Quando tocar a bigorna, ela vai responder.'] },
  ], [L('Quem é você... Ah. O menino Fozag.', 'Chega perto. Deixa eu ver suas mãos.', '...Calos de quem segura lâmina desde cedo. Muito cedo. O Ludo nunca soube esperar.')],
  L('Força sem disciplina é selvageria.', 'Volte quando quiser bater na bigorna.', 'Meu filho Draven treina no Coliseu. Se encontrar com ele, não perca. Ele odeia quem perde.'));
  cadeia('vex_ordem', 'Vex Boamek', [
    { id: 'XO1', titulo: 'Rank D: Legitimar o Rank', desc: 'Derrubar 15 criaturas das Ruínas Soterradas (Torre de Caça) e relatar ao General Vex, na Ordem.', obj: { matou: /^tc4_/, n: 15, texto: 'Derrubar 15 criaturas das Ruínas Soterradas' },
      premio: [item('eq_elmo_rank', 'Elmo do Rank Legítimo', 'cabeca', 'especial', 20, 'boamek', 'Todo rank da Ordem passa pelas mãos de Vex. Este elmo marca quem passou.')],
      pedido: ['Na Ordem, eu legitimo os ranks. Nada sobe sem passar por mim.', 'Rank D para começar. Quinze criaturas das Ruínas Soterradas.'],
      fim: ['Legítimo. Próximo.'] },
    { id: 'XO2', titulo: 'Rank C: A Infantaria Pesada', desc: 'Levar 8 Escamas do Lodo ao General Vex (couraças da Infantaria Pesada).', obj: { mat: { escama_lodo: 8 } },
      premio: [item('eq_couraca_infantaria', 'Couraça da Infantaria Pesada', 'torso', 'lendaria', 22, 'boamek', 'Escama de lodo curtida sob placas de ferro. Pesada, mas ninguém da Infantaria reclama.')],
      pedido: ['A Infantaria Pesada precisa de couraça nova. Escama do lodo, curtida, aguenta corte.', 'Oito escamas.'],
      fim: ['Oito. Vão virar dez couraças. Uma é sua.'] },
    { id: 'XO3', titulo: 'Rank B: O Velho das Lâminas', desc: 'Derrubar O Velho das Lâminas, nas Cavernas do Cristal, e relatar ao General Vex.', obj: { matou: 'rw_a4_chefe', texto: 'Derrubar O Velho das Lâminas' },
      premio: ['arco_da_engrenagem'],
      pedido: ['Rank B. No fundo das Cavernas do Cristal tem uma fera que carrega osso cortado por lâmina antiga.', 'Quero saber de quem eram as lâminas. Derrube e traga a resposta.'],
      fim: ['Lâminas Boamek. Antigas. De antes do Juramento.', 'A família não esquece onde perdeu o próprio aço.'] },
    { id: 'XO4', titulo: 'Rank A: O Juramento na Arena', desc: 'Derrubar a Matriarca das Dunas (Torre de Caça) e relatar ao General Vex.', obj: { matou: 'tc1_chefe', texto: 'Derrubar a Matriarca das Dunas' },
      premio: [item('eq_botas_arena', 'Botas da Arena Boamek', 'botas', 'lendaria', 24, 'boamek', 'Sola de ferro fino. Na areia do Coliseu, ninguém escorrega com elas.')],
      pedido: ['Rank A. A Matriarca das Dunas.', 'Lá fora não tem plateia. Lute como se tivesse.'],
      fim: ['Lutou bonito. Ninguém viu. Eu soube.'] },
    { id: 'XO5', titulo: 'Rank S: A Raiz', desc: 'Derrubar A Raiz Necrótica (Coração da Torre) e relatar ao General Vex.', obj: { matou: 'tc7_chefe', texto: 'Derrubar A Raiz Necrótica' },
      premio: ['katana_do_trovao_preso'], ouro: 900, xp: 4200,
      pedido: ['Rank S. A Raiz Necrótica. O Ludo diz que você consegue. O Ludo diz muita coisa.', 'Prove para mim, não para ele.'],
      fim: ['Provou. O Ludo vai dizer que sabia.', 'A katana do trovão preso. Ela canta quando chove.'] },
  ], [L('Na Ordem eu sou o General Vex. O martelo fica lá fora. Aqui, o que bate é a palavra.')], L('Rank por rank.', 'O Juramento vale aqui dentro também.'), { respeito: 4 });

  // ---------------------------------------------------------------------------------------------------
  // ROKAN KOANI
  // ---------------------------------------------------------------------------------------------------
  cadeia('rokan_casa', 'Rokan Koani', [
    { id: 'KF1', titulo: 'O Mercado Escondido', desc: 'Ir ao Distrito Escondido de Valfendra e voltar ao General Rokan.', obj: { visitar: 'vf_mercado', texto: 'Ir ao Distrito Escondido' },
      premio: [item('eq_luvas_nevoa', 'Luvas da Névoa', 'maos', 'especial', 18, 'koani', 'Não deixam marca. Nem em vidro, nem em pele.')],
      pedido: ['...', 'Você me viu antes de eu falar. Poucos veem.', 'O Mercado Negro tem uma banca Koani que eu não autorizei. Vá ao Distrito Escondido e veja. Só veja.'],
      fim: ['Você não comprou nada. Bom. Quem compra lá vira cliente. Quem só olha vira problema deles.'] },
    { id: 'KF2', titulo: 'O Quadro do Conselho', desc: 'Ler o quadro do Conselho Real, no Salão das Audiências, e voltar ao General Rokan.', obj: { examinar: 'cv_conselho', texto: 'Ler o quadro do Conselho Real' },
      premio: [item('eq_capuz_julgador', 'Capuz do Julgador', 'cabeca', 'especial', 20, 'koani', 'Violeta tão escuro que parece buraco. O capuz que os aprendizes do Julgador ganham.')],
      pedido: ['No castelo há um quadro com os nomes do Conselho. E um espaço vazio onde um nome saiu.', 'Conte-me como está a madeira desse espaço.'],
      fim: ['Mais clara. Então saiu há pouco. Não há anos.', 'Isso muda tudo. Ou nada. Os Koani anotam e esperam.'] },
    { id: 'KF3', titulo: 'Palavras do Escrivão', desc: 'Falar com a Cronista Real, na Galeria dos Reis, e voltar ao General Rokan.', obj: { falar: 'cv_cronista', texto: 'Ouvir a Cronista Real' },
      premio: [item('eq_amuleto_espiral', 'Amuleto da Espiral Antiga', 'amuleto', 'lendaria', 22, 'koani', 'A espiral Koani em prata velha. Os mais antigos dizem que ela gira quando alguém mente perto.')],
      pedido: ['A Cronista Real escreve dois livros. Um para o rei, outro para ela.', 'Converse com ela. Não pergunte nada. Quem não pergunta ouve mais.'],
      fim: ['Ela falou do caderno separado. Para você. Uma criança.', 'É por isso que eu mando crianças.'] },
    { id: 'KF4', titulo: 'Runas Apagadas', desc: 'Levar 5 Pós de Ruína e 3 Lascas de Selo ao General Rokan.', obj: { mat: { po_ruina: 5, lasca_selo: 3 } },
      premio: ['wakizashi_do_lotus_negro'],
      pedido: ['As ruínas do Leste têm runas apagadas. Apagadas de propósito.', 'Cinco pós de ruína e três lascas. O Arquivo quer saber o que diziam.'],
      fim: ['Diziam nomes. De quem guardava aquelas ruínas antes da Ordem existir.', 'A wakizashi é sua. Não pergunte de quem era. Ela também não pergunta.'] },
    { id: 'KF5', titulo: 'O Quadro Coberto', desc: 'Examinar o quadro coberto no Salão Nobre da Casa Fozag e voltar ao General Rokan.', obj: { examinar: 'fz_quadro_coberto', texto: 'Examinar o quadro coberto dos Fozag' },
      premio: [item('eq_manto_julgador', 'Manto do Julgador das Trevas', 'torso', 'lendaria', 25, 'koani', 'O manto de Rokan tem serpentes de névoa bordadas. Este tem uma só, e ela dorme.')], ouro: 800, xp: 4000,
      pedido: ['Agora o que é difícil. Na casa do seu pai há um quadro coberto.', 'Não estou pedindo que você traia ninguém. Estou pedindo que você olhe. Olhar não é trair.', 'Você decide se volta.'],
      fim: ['Você voltou.', '...Céu amarelo-ouro numa ponta. Moldura dourada.', 'Obrigado, Zero. Os Koani pagam bem. E esquecem melhor ainda.'] },
  ], [L('...', 'Nunca atravesse sua sombra com a lâmina. Você já sabia, não sabia? Ninguém te ensinou. Hm.')],
  L('Você não me viu aqui.', 'Os Koani lembram de tudo. Até do que você ainda vai fazer.', 'Meu filho fez voto de silêncio. Você fala pouco também. Vocês se dariam bem.'));
  cadeia('rokan_ordem', 'Rokan Koani', [
    { id: 'KO2', titulo: 'Rank C: O Subsolo', desc: 'Derrubar 10 criaturas do Subsolo Queimado e relatar ao General Rokan, na Ordem.', obj: { matou: /^re_a3_m/, n: 10, texto: 'Derrubar 10 criaturas do Subsolo Queimado' },
      premio: [item('eq_botas_sombra', 'Botas do Passo Sombrio', 'botas', 'especial', 21, 'koani', 'Leves como cinza. O som do passo chega depois de você.')],
      pedido: ['Rank C. O Subsolo Queimado foi laboratório de alguém. As criaturas de lá não nasceram: foram feitas.', 'Dez. Depois me diga o que viu nos olhos delas.'],
      fim: ['Medo. Criatura feita tem medo. Criatura nascida, não.', 'Anotado.'] },
    { id: 'KO3', titulo: 'Rank B: As Ruínas Soterradas', desc: 'Chegar às Ruínas Soterradas da Torre de Caça e relatar ao General Rokan.', obj: { visitar: 'tc_r4', texto: 'Chegar às Ruínas Soterradas' },
      premio: [item('eq_calcas_infiltracao', 'Calças da Infiltração', 'pernas', 'especial', 22, 'koani', 'Pano cinza que não brilha nem à luz da lua.')],
      pedido: ['Rank B. As Ruínas Soterradas têm marcas que não são da Torre.', 'Vá, olhe as paredes, volte. Não escreva nada. Lembre.'],
      fim: ['Você lembrou de onze marcas. Eu tinha anotado doze. Bom o bastante.'] },
    { id: 'KO4', titulo: 'Rank A: A Fera do Topo', desc: 'Derrubar A Fera do Topo e relatar ao General Rokan.', obj: { matou: 're_a4_chefe', texto: 'Derrubar A Fera do Topo' },
      premio: [item('eq_anel_julgamento', 'Anel do Julgamento Sombrio', 'anel', 'lendaria', 24, 'koani', 'Um anel de ônix sem brilho. Os Koani dizem que ele julga quem usa antes de julgar o inimigo.')],
      pedido: ['Rank A. A Fera do Topo. Alguém soltou aquela coisa na Masmorra das Correntes. Quero saber se foi de propósito.'],
      fim: ['Foi. As correntes dela foram cortadas, não quebradas.', 'Isso vai para o Arquivo. E fica lá.'] },
    { id: 'KO5', titulo: 'Rank S: O Que Não se Arquiva', desc: 'Derrubar A Raiz Necrótica e relatar ao General Rokan.', obj: { matou: 'tc7_chefe', texto: 'Derrubar A Raiz Necrótica' },
      premio: ['adaga_do_eclipse_roxo'],
      pedido: ['Rank S. A Raiz Necrótica cresceu de alguma coisa que caiu no Coração da Torre.', 'Derrube. E se vir o que caiu, não me conte aqui. Me conte no jardim.'],
      fim: ['Não conte. Ainda não. A Ordem tem paredes; as paredes têm Koani.'] },
    { id: 'KO6', titulo: 'Rank X: O Julgador', desc: 'Derrubar o Colosso do Fosso e A Coisa do Oásis (Torre de Caça) e relatar ao General Rokan.', obj: { matou: ['tc6_chefe', 'tc3_chefe'], n: 2, texto: 'Derrubar o Colosso do Fosso e A Coisa do Oásis' },
      premio: [item('eq_capuz_devoradora', 'Capuz da Devoradora da Névoa', 'cabeca', 'lendaria', 27, 'koani', 'A técnica do General Rokan tem forma de serpentes de névoa. Este capuz tem duas, enroladas na borda.')], ouro: 900, xp: 4200,
      pedido: ['Rank X. Dois de uma vez. O Colosso do Fosso e A Coisa do Oásis.', 'A assinatura do Monarca está aqui. A minha também. Agora falta a sua.'],
      fim: ['Rank X. Fozag, Boamek, Onsep... ninguém vai acreditar que foi uma criança. Ótimo. Melhor assim.'] },
  ], [L('Na Ordem eu julgo. Os traidores, os que mentem para a Ordem, os que trazem o passado para dentro.', 'Você não tem passado. Ainda. Bom para você.')], L('Rank por rank.', 'Dentro da Ordem, o passado não existe. Lá fora, ele espera.'), { respeito: 4 });

  // ---------------------------------------------------------------------------------------------------
  // DRAKAR ONSEP
  // ---------------------------------------------------------------------------------------------------
  cadeia('drakar_casa', 'Drakar Onsep', [
    { id: 'DF1', titulo: 'Silêncio', desc: 'Olhar o espelho na Sala do Silêncio e voltar ao General Drakar.', obj: { examinar: 'on_espelho', texto: 'Olhar o espelho da Sala do Silêncio' },
      premio: [item('eq_faixas_ki', 'Faixas do Ki', 'maos', 'especial', 17, 'onsep', 'Faixas de algodão verde-escuro com uma runa de foco. Ki primeiro, sempre.')],
      pedido: ['...', '...', 'Você ficou quieto. Bom.', 'Vá à Sala do Silêncio. Levante o pano do espelho. Não precisa me contar o que viu.'],
      fim: ['...', 'Você não contou. Eu não perguntei. Assim os Onsep conversam.'] },
    { id: 'DF2', titulo: 'Cristal e Foco', desc: 'Levar 6 Cristais da Toca ao General Drakar.', obj: { mat: { cristal_toca: 6 } },
      premio: [item('eq_amuleto_oitavo', 'Amuleto do Oitavo Pulso', 'amuleto', 'lendaria', 20, 'onsep', 'Oito marcas gravadas em jade. Ninguém sabe o que é o Oitavo Pulso. Quem usa sente o próprio coração bater mais devagar.')],
      pedido: ['O cristal das cavernas guarda luz sem fogo. A meditação também.', 'Seis cristais. Para os novos Seladores.'],
      fim: ['Seis. Você não quebrou nenhum na estrada. Mãos calmas.'] },
    { id: 'DF3', titulo: 'Fendas Pequenas', desc: 'Derrubar 12 criaturas das Galerias Alagadas e voltar ao General Drakar.', obj: { matou: /^rw_a3_m/, n: 12, texto: 'Derrubar 12 criaturas das Galerias Alagadas' },
      premio: [item('eq_calcas_seladores', 'Calças dos Seladores', 'pernas', 'especial', 20, 'onsep', 'Pano verde-escuro com bainha de prata. Para sentar no chão do bosque horas a fio.')],
      pedido: ['Coisas pequenas passam por fendas pequenas. As galerias do Oeste estão cheias delas.', 'Doze. Depois a Ilsa sela o resto.'],
      fim: ['Selado.', 'Você respira melhor depois de lutar. Os outros respiram pior. Interessante.'] },
    { id: 'DF4', titulo: 'Onde a Pedra é Riscada', desc: 'Ir ao Cemitério das Lâminas e voltar ao General Drakar.', obj: { visitar: 'rw_laminas', texto: 'Ir ao Cemitério das Lâminas' },
      premio: ['wakizashi_das_runas_violetas'],
      pedido: ['Há um lugar onde as lâminas dormem de pé. Os Onsep selaram aquele chão há muito tempo.', 'Vá até lá. Fique em silêncio um instante. Volte.'],
      fim: ['Você trouxe o silêncio de lá. Dá para sentir.', 'A wakizashi das runas violetas. Era de um Selador que nunca voltou daquele chão.'] },
    { id: 'DF5', titulo: 'O Espelho Verdadeiro', desc: 'Entrar na Gruta do Espelho, no Subsolo Queimado, e voltar ao General Drakar.', obj: { visitar: 're_espelho', texto: 'Entrar na Gruta do Espelho' },
      premio: [item('eq_bracelete_runico', 'Bracelete Rúnico', 'anel', 'lendaria', 24, 'onsep', 'Réplica fiel do bracelete do General Drakar. As runas mudam de lugar quando ninguém olha.')], ouro: 800, xp: 4000,
      pedido: ['O espelho da Sala do Silêncio é cópia. O verdadeiro fica numa gruta, na Rota do Leste.', 'Os Onsep olham uma vez na vida. Você vai olhar cedo demais. Eu sei. Vá mesmo assim.'],
      fim: ['...', 'Você vai lembrar do que viu numa idade em que vai fazer sentido. Agora, só guarde.', 'O bracelete. Aperte quando o coração correr.'] },
  ], [L('...', '...', 'Senta.')], L('...', 'Respire.', 'Silêncio é respeito.'));
  cadeia('drakar_ordem', 'Drakar Onsep', [
    { id: 'DO1', titulo: 'Rank D: O Bracelete', desc: 'Examinar o mapa do Salão dos Selos (Fortaleza Onsep) e relatar ao General Drakar, na Ordem.', obj: { examinar: 'on_bracelete', texto: 'Examinar o mapa do Salão dos Selos' },
      premio: [item('eq_capuz_selador', 'Capuz do Selador', 'cabeca', 'especial', 19, 'onsep', 'Verde-escuro e prata. Os Seladores cobrem a cabeça para não ouvir o que está do outro lado da porta.')],
      pedido: ['Na Ordem eu falo. Pouco.', 'No mapa do Salão dos Selos há um círculo vermelho. Olhe e volte.'],
      fim: ['Ynthar. Selada por nós e pelo metal dos Boamek.', 'Nunca reabrir.'] },
    { id: 'DO2', titulo: 'Rank C: O Oásis Podre', desc: 'Derrubar 10 criaturas do Oásis Podre (Torre de Caça) e relatar ao General Drakar.', obj: { matou: /^tc3_/, n: 10, texto: 'Derrubar 10 criaturas do Oásis Podre' },
      premio: [item('eq_botas_bosque', 'Botas do Bosque dos Selos', 'botas', 'especial', 21, 'onsep', 'Couro macio, cheiro de folha. Não quebram graveto.')],
      pedido: ['Rank C. A água do oásis apodreceu por uma runa solta. Dez criaturas. A runa a Ilsa resolve.'],
      fim: ['A água vai limpar em sete dias.'] },
    { id: 'DO3', titulo: 'Rank B: Lascas de Selo', desc: 'Levar 6 Lascas de Selo ao General Drakar.', obj: { mat: { lasca_selo: 6 } },
      premio: [item('eq_couraca_taijutsu', 'Couraça do Taijutsu', 'torso', 'lendaria', 23, 'onsep', 'Leve como pano, firme como couro. Feita para quem luta de mãos vazias.')],
      pedido: ['Rank B. Seis lascas de selo antigo. A Ordem precisa refazer um selo na Sala dos Sicários.'],
      fim: ['O selo da Ordem impede habilidades proibidas dentro destas paredes.', 'Agora, impede melhor.'] },
    { id: 'DO4', titulo: 'Rank A: A Coisa do Oásis', desc: 'Derrubar A Coisa do Oásis e relatar ao General Drakar.', obj: { matou: 'tc3_chefe', texto: 'Derrubar A Coisa do Oásis' },
      premio: [item('eq_anel_portal', 'Anel do Portal Fechado', 'anel', 'lendaria', 24, 'onsep', 'Uma pedra verde com um círculo fechado dentro. Os Onsep fecham portas. Este anel fecha a sua.')],
      pedido: ['Rank A. A Coisa do Oásis é o que segurava a runa solta.'],
      fim: ['...', 'Bom.'] },
    { id: 'DO5', titulo: 'Rank S: Julgamento das Sombras', desc: 'Derrubar o Colosso do Fosso e relatar ao General Drakar.', obj: { matou: 'tc6_chefe', texto: 'Derrubar o Colosso do Fosso' },
      premio: ['katar_do_diabo_runico'], ouro: 900, xp: 4200,
      pedido: ['Rank S. O Colosso do Fosso.', 'Você não precisa de arma. Mas leve uma.'],
      fim: ['O Gai de Vanires não dá elogio.', '...', 'Bom trabalho, menino.'] },
  ], [L('...', 'O General Drakar está ouvindo. Fale.')], L('...', 'Silêncio é respeito.'), { respeito: 4 });

  // ---------------------------------------------------------------------------------------------------
  // OKODA VANIRES (10 no palácio, 5 na Ordem)
  // ---------------------------------------------------------------------------------------------------
  const okA = [L('Então você é o menino que os quatro clãs reconheceram. Ou que vai ser.', 'Não se ajoelhe. Ajoelhar é para quem pede alguma coisa. Você ainda não pediu nada.'),
    L('O Ludo diz que você é o filho dele. O Ludo diz muitas coisas que são verdade de um jeito só dele.', 'Eu sou o rei. Eu gosto de verdades inteiras. Faça trabalho de verdade para mim e terá recompensa de rei.')];
  cadeia('okoda_casa', 'Rei Okoda', [
    { id: 'RK1', titulo: 'Saudação aos Boamek', desc: 'Levar a saudação do Rei ao Guarda-Mor Ulf, no Salão do Juramento (Fortaleza Boamek), e voltar ao Rei.', obj: { falar: 'bm_guardamor', texto: 'Falar com o Guarda-Mor Ulf' },
      premio: [item('eq_luvas_real', 'Luvas da Corte', 'maos', 'especial', 18, 'vanires', 'Couro branco com fio de ouro. Um rei não aperta mão sem luva.')],
      pedido: ['Um rei mantém o reino de pé visitando quem o sustenta.', 'Leve minha saudação aos Boamek. Ao Guarda-Mor. O Vex já sabe que eu o estimo; os soldados dele precisam ouvir.'],
      fim: ['O Ulf disse que você entrou como dono da casa. Bom. É assim que se leva uma saudação real.'] },
    { id: 'RK2', titulo: 'Saudação aos Onsep', desc: 'Falar com a Mestra Seladora Ilsa, na Fortaleza Onsep, e voltar ao Rei.', obj: { falar: 'on_mestra', texto: 'Falar com a Mestra Ilsa' },
      premio: [item('eq_amuleto_corte', 'Amuleto da Corte Real', 'amuleto', 'especial', 19, 'vanires', 'Um pequeno sol de ouro. Abre portas de palácio e fecha bocas de guarda.')],
      pedido: ['Os Onsep vivem no bosque e esquecem que existe um rei. É saudável. Mas lembre-os.', 'A Mestra Ilsa. Ela vai ficar calada. Isso é resposta.'],
      fim: ['Ela ficou calada? Então mandou lembranças.'] },
    { id: 'RK3', titulo: 'Saudação aos Koani', desc: 'Falar com a Arquivista Noor, no Arquivo dos Sussurros (Fortaleza Koani), e voltar ao Rei.', obj: { falar: 'ko_arquivista', texto: 'Falar com a Arquivista Noor' },
      premio: [item('eq_capuz_real', 'Capuz do Mensageiro Real', 'cabeca', 'especial', 20, 'vanires', 'O capuz dos mensageiros do rei: ninguém os detém, ninguém os lembra.')],
      pedido: ['Os Koani sabem tudo o que eu faço antes de eu fazer. Vamos devolver a gentileza.', 'Vá ao Arquivo deles. Fale com a arquivista. Diga só: "O rei mandou lembranças."'],
      lembra: ['O Arquivo dos Koani só se abre a quem já trabalhou para a Casa deles. Se ainda não abriu, faça um serviço para o Mestre das Sombras primeiro.'],
      fim: ['Ela sorriu? Então anotou. Tudo bem. Eu também anoto.'] },
    { id: 'RK4', titulo: 'Saudação ao Véu', desc: 'Falar com a Irmã Celina, no Claustro do Véu Branco, e voltar ao Rei.', obj: { falar: 'vb_irma', texto: 'Falar com a Irmã Celina' },
      premio: [item('eq_veste_real', 'Veste do Pajem Real', 'torso', 'especial', 21, 'vanires', 'Azul e ouro, com o brasão Vanires no peito. Os pajens do castelo invejariam.')],
      pedido: ['O Bento reza por mim todo amanhecer. Retribua: leve minha gratidão ao Véu Branco.'],
      fim: ['A Irmã Celina vai rezar duas vezes por mim agora. Uma pelo rei, outra pelo mensageiro.'] },
    { id: 'RK5', titulo: 'Saudação à Casa Fozag', desc: 'Falar com o Mordomo Cassius, no Salão Nobre da Casa Fozag, e voltar ao Rei.', obj: { falar: 'fz_mordomo', texto: 'Falar com o Mordomo Cassius' },
      premio: [item('eq_anel_coroa', 'Anel da Coroa Menor', 'anel', 'lendaria', 22, 'vanires', 'Uma pequena coroa de ouro velho. Era de um príncipe que não chegou a reinar.')],
      pedido: ['Agora a sua própria casa. O Ludo nunca vem ao castelo: manda relatório. Mande você o meu.', 'Diga ao mordomo que o rei agradece o Sul. Só isso. Ele vai entender o resto.'],
      fim: ['O mordomo entendeu? Então o Ludo também.', '...Você é uma criança boa, Zero. Cuidado com quem gosta disso em você.'] },
    { id: 'RK6', titulo: 'O Tributo das Duas Rotas', desc: 'Levar 8 Cascos de Duna e 8 Penas da Escarpa ao Rei (tributo das duas pontas do mundo).', obj: { mat: { casco_duna: 8, pena_escarpa: 8 } },
      premio: ['arco_da_rosa_dourada'],
      pedido: ['O reino tem duas pontas: o Junco e a Escarpa. Os dois pagam tributo à coroa.', 'Quero um tributo seu, das duas pontas. Oito cascos de duna, oito penas da escarpa. Vou mandar fazer escudos para a Guarda Real.'],
      fim: ['Das duas pontas do mundo, por um menino só. Os coletores de impostos deviam aprender com você.'] },
    { id: 'RK7', titulo: 'O Velho das Lâminas', desc: 'Derrubar O Velho das Lâminas, nas Cavernas do Cristal, e voltar ao Rei.', obj: { matou: 'rw_a4_chefe', texto: 'Derrubar O Velho das Lâminas' },
      premio: [item('eq_calcas_real', 'Calças da Guarda Real', 'pernas', 'lendaria', 23, 'vanires', 'Prata nas canelas, ouro na cintura. A Guarda Real não sai de casa sem.')],
      pedido: ['No Oeste, nas Cavernas do Cristal, há uma fera velha que corta o caminho dos mercadores de cristal.', 'O Junco paga tributo e não tem proteção. Isso é vergonha da coroa. Resolva por mim.'],
      fim: ['Os mercadores do Junco já mandaram carta. O primeiro elogio ao rei em dez anos.'] },
    { id: 'RK8', titulo: 'A Fera do Topo', desc: 'Derrubar A Fera do Topo e voltar ao Rei.', obj: { matou: 're_a4_chefe', texto: 'Derrubar A Fera do Topo' },
      premio: [item('eq_botas_real', 'Botas do Passo Real', 'botas', 'lendaria', 24, 'vanires', 'Ouro e couro branco. No mármore do castelo, fazem um som que todo guarda reconhece.')],
      pedido: ['Agora o Leste. A Escarpa tem uma fera no fundo da masmorra que nem a Guilda derrubou.', 'O Mirante paga tributo. O Mirante vai ter paz.'],
      fim: ['O Ancião do Mirante acendeu o fogo de vigília em seu nome. Ele nunca fez isso por mim.'] },
    { id: 'RK9', titulo: 'O Colosso', desc: 'Derrubar o Colosso do Fosso (Torre de Caça) e voltar ao Rei.', obj: { matou: 'tc6_chefe', texto: 'Derrubar o Colosso do Fosso' },
      premio: [item('eq_couraca_real', 'Couraça do Selo Primordial', 'torso', 'lendaria', 26, 'vanires', 'Ouro sobre aço negro, com o selo dos três círculos no peito. Os Vanires guardam o selo que segura o reino.')],
      pedido: ['A Torre de Caça é da Ordem. Mas o que sai dela ameaça o reino, e o reino é meu.', 'O Colosso do Fosso.'],
      fim: ['O Capitão da Guarda mandou dizer que a Torre está mais quieta. Quieta é bom. Quieta é reino.'] },
    { id: 'RK10', titulo: 'A Raiz e o Rei', desc: 'Derrubar A Raiz Necrótica (Coração da Torre) e voltar ao Rei.', obj: { matou: 'tc7_chefe', texto: 'Derrubar A Raiz Necrótica' },
      premio: ['arco_do_halo', item('eq_insignia_rei', 'Insígnia do Rei', 'amuleto', 'lendaria', 28, 'vanires', 'A insígnia que só o rei dá. Com ela, o portador fala em nome da coroa por um dia. Uma vez na vida.')], ouro: 1500, xp: 6000,
      pedido: ['A última. A Raiz Necrótica, no Coração da Torre.', 'Dizem que ela cresceu de algo que caiu do céu há muito tempo. O Bento diz que é castigo. O Rokan diz que é arquivo.', 'Eu digo que é problema. E problema do reino é problema do rei.'],
      fim: ['...', 'Zero. Ajoelhe-se.', '...Agora levante. Não foi para pedir. Foi para lembrar que você pode.', 'A Insígnia do Rei. E o arco do halo. Você serviu à coroa dez vezes. A coroa não esquece.'] },
  ], okA, L('Volte quando quiser. O castelo é do reino.', 'A princesa Jade quer conhecer você. Cuidado com o lobo.', 'O Liam está em missão. Quando voltar, vocês vão se entender: os dois levam tudo a sério demais.'));
  cadeia('okoda_ordem', 'Rei Okoda', [
    { id: 'RO1', titulo: 'Rank C: A Escala', desc: 'Ler a escala de turnos no átrio da Ordem e relatar ao Rei, no Salão do Conselho.', obj: { examinar: 'ordem_escala', texto: 'Ler a escala de turnos do átrio' },
      premio: [item('eq_anel_controlador', 'Anel do Controlador', 'anel', 'especial', 21, 'vanires', 'O sinete do Controlador da Ordem. Um carimbo sem nome, só com o selo dos três círculos.')],
      pedido: ['Na Ordem eu não sou rei: sou o Controlador. Os Generais mandam; eu confiro.', 'Leia a escala de turnos do átrio. Quero saber quem está de guarda quando eu não estou.'],
      fim: ['Os mesmos nomes de sempre. Bom. Ou ruim. Na Ordem, é igual.'] },
    { id: 'RO2', titulo: 'Rank B: O Portão do Descarte', desc: 'Chegar ao Portão do Descarte da Torre de Caça e relatar ao Rei.', obj: { visitar: 'tc_atrio_n', texto: 'Chegar ao Portão do Descarte' },
      premio: [item('eq_capuz_controlador', 'Capuz do Controlador', 'cabeca', 'lendaria', 23, 'vanires', 'Prata fosca. Quem confere os Generais não pode brilhar mais que eles.')],
      pedido: ['A Torre de Caça tem dois portões. O do Descarte fica no meu reino; o que sai de lá, sai para o meu povo.', 'Vá, veja, conte.'],
      fim: ['O Capitão da Guarda trata o portão como casa. Isso me tranquiliza.'] },
    { id: 'RO3', titulo: 'Rank A: O Coração da Torre', desc: 'Derrubar 20 criaturas do Coração da Torre e relatar ao Rei.', obj: { matou: /^tc7_/, n: 20, texto: 'Derrubar 20 criaturas do Coração da Torre' },
      premio: [item('eq_calcas_controlador', 'Calças do Controlador', 'pernas', 'lendaria', 25, 'vanires', 'Azul-noite com bordado de ouro. Feitas para ficar em pé muitas horas sem que ninguém perceba o cansaço.')],
      pedido: ['Rank A. Vinte criaturas do Coração da Torre. A Ordem precisa saber quantas ainda nascem lá.'],
      fim: ['Nascem menos. Os Generais vão dizer que foi mérito deles.'] },
    { id: 'RO4', titulo: 'Rank S: Aço para a Coroa', desc: 'Levar 6 Chifres do Topo e 6 Ossos Cortados ao Rei.', obj: { mat: { chifre_topo: 6, osso_lamina: 6 } },
      premio: ['arco_brasa_do_abismo'],
      pedido: ['Rank S. A Jürkan precisa de um cabo novo. O de agora é de antes de mim.', 'Seis chifres do topo e seis ossos cortados. O ferreiro real faz o resto.'],
      fim: ['A Jürkan vai sentir a sua mão no cabo. Espero que goste dela.'] },
    { id: 'RO5', titulo: 'Rank X: As Duas Rainhas', desc: 'Derrubar a Matriarca das Dunas e A Coisa do Oásis e relatar ao Rei.', obj: { matou: ['tc1_chefe', 'tc3_chefe'], n: 2, texto: 'Derrubar a Matriarca das Dunas e A Coisa do Oásis' },
      premio: [item('eq_manto_controlador', 'Manto do Controlador da Ordem', 'torso', 'lendaria', 28, 'vanires', 'O manto que o Rei usa no Conselho. Este é o segundo que já existiu. O primeiro está com ele.')], ouro: 1200, xp: 5000,
      pedido: ['Rank X. Eu mesmo assino. A Matriarca das Dunas e A Coisa do Oásis.', 'Dentro da Ordem, o passado não existe. O futuro, sim. Vá construir o seu.'],
      fim: ['Rank X, assinado por mim, cumprido por você.', 'O manto. Os Generais vão olhar torto. Deixe. Olhar torto é o esporte favorito deles.'] },
  ], [L('No Salão do Conselho, eu sou o Controlador. Os Generais mandam, eu confiro. Às vezes desconfio.')], L('O Conselho começa ao meio-dia.', 'Rank por rank, como todos.'), { respeito: 4 });

  // ---------------------------------------------------------------------------------------------------
  // BENTO VANBERK (5, na catedral)
  // ---------------------------------------------------------------------------------------------------
  cadeia('bento_casa', 'Bento Vanberk', [
    { id: 'BV1', titulo: 'A Lei do Templo', desc: 'Ler a inscrição da pia, no Adro de Aurea-Thal, e voltar ao Grão-Liturgista.', obj: { examinar: 'vb_inscricao', texto: 'Ler a inscrição da pia do adro' },
      premio: [item('eq_amuleto_ritutarica', 'Amuleto da Ritutarica', 'amuleto', 'especial', 19, 'vanberk', 'Uma oração gravada em ouro tão fino que parece fio de cabelo. Ritutarica: oração que segura coisa pesada.')],
      pedido: ['Criança. Aproxime-se. Aqui ninguém morde. Quase ninguém.', 'Antes de qualquer coisa, aprenda a lei do templo. Está escrita na pia do adro. Leia e volte.'],
      fim: ['"Nenhuma runa fora dos templos." E o nome que não se diz.', 'Você não perguntou qual era. Muito bem. Já é meio caminho para a fé.'] },
    { id: 'BV2', titulo: 'Sob o Ouro', desc: 'Ler o livro no atril da Biblioteca dos Círculos e voltar ao Grão-Liturgista.', obj: { examinar: 'vb_nome', texto: 'Ler o livro do atril' },
      premio: [item('eq_capuz_veu', 'Capuz do Véu Branco', 'cabeca', 'especial', 20, 'vanberk', 'Linho branco sobre um aro de ouro. Esconde os olhos de quem não quer ver.')],
      pedido: ['Na biblioteca, um nome está coberto de ouro. O ouro não é enfeite, é tampa.', 'Vá e veja a tampa. Só a tampa.'],
      fim: ['Viu a tampa e não tentou raspar. Há sacerdotes de quarenta anos que não conseguem isso.'] },
    { id: 'BV3', titulo: 'Incenso de Cinza', desc: 'Levar 6 Cinzas Vivas ao Grão-Liturgista (para o incenso dos selos).', obj: { mat: { cinza_viva: 6 } },
      premio: [item('eq_veste_liturgista', 'Veste do Liturgista', 'torso', 'lendaria', 23, 'vanberk', 'Branco e dourado, como a aura do Grão-Liturgista. O tecido não suja, dizem. Ninguém testou.')],
      pedido: ['Os selos sagrados se alimentam de oração e de fumaça. A fumaça precisa de cinza que não esfria.', 'Seis cinzas vivas, do subsolo do Leste.'],
      fim: ['O incenso vai queimar quarenta dias. Quarenta dias de selo firme. Obrigado, criança.'] },
    { id: 'BV4', titulo: 'As Almas da Masmorra', desc: 'Derrubar 10 criaturas da Masmorra das Correntes e voltar ao Grão-Liturgista.', obj: { matou: /^re_a4_m/, n: 10, texto: 'Derrubar 10 criaturas da Masmorra das Correntes' },
      premio: [item('eq_luvas_selo', 'Luvas do Selo Sagrado', 'maos', 'lendaria', 24, 'vanberk', 'Brancas, com uma oração bordada em cada dedo. Bater com elas é quase rezar.')],
      pedido: ['Na Masmorra das Correntes, a Leste, gente morreu presa. O que ficou lá não descansa.', 'Liberte dez. O Véu reza pelo resto.'],
      fim: ['Rezei por cada uma. Uma delas disse o seu nome. Você conhecia alguém de lá?', Z('Não, senhor.'), 'Então ela vai conhecer você. Que seja para o bem.'] },
    { id: 'BV5', titulo: 'O Espelho e a Fé', desc: 'Entrar na Gruta do Espelho e voltar ao Grão-Liturgista.', obj: { visitar: 're_espelho', texto: 'Entrar na Gruta do Espelho' },
      premio: [item('eq_anel_aurea', 'Anel de Aurea-Thal', 'anel', 'lendaria', 25, 'vanberk', 'Ouro branco com uma pedra que brilha de madrugada, na hora em que o Grão-Liturgista reza.')], ouro: 800, xp: 4000,
      pedido: ['Os Onsep têm um espelho que mostra o que vem. O Véu desconfia de tudo que mostra o que vem.', 'Vá até ele. Mas olhe com fé, não com medo. A fé vê a mesma coisa e não se apavora.'],
      fim: ['Você olhou com fé? ...Não precisa responder. Seus olhos responderam.', 'O anel de Aurea-Thal. Que ele te lembre da madrugada quando a noite for comprida.'] },
  ], [L('Que a luz do Véu esteja com você, criança.', 'Sou Bento, Grão-Liturgista. Rezo por este reino desde antes de você nascer. Rezo também por você, embora não soubesse seu nome.')],
  L('Que o Véu te guarde.', 'A madrugada é a hora em que os selos ouvem melhor.', 'Há um nome que não se diz aqui dentro. Obrigado por não dizer.'));
  V.FALAS.bento_ordem = [{ linhas: L('No Conselho, eu não mando missões, criança. Eu rezo pelo selo junto com os Generais.', 'As minhas tarefas, você encontra na catedral. Na madrugada ou ao entardecer.') }];

  // ====================================================================================================
  // Blade, Ludo e Zero: a família na fortaleza
  // ====================================================================================================
  V.FALAS.fz_blade = [
    { uma: true, linhas: L('Irmão! Aqui dentro pode, ninguém conta. Quer dizer, todo mundo conta, mas ninguém liga.', Z('Blade.'), 'A ceia é a única hora em que o pai sorri. Quase sorri. Fica perto.') },
    { se: { missao: 'LF4', estado: 'ativa' }, linhas: L(Z('O pai mandou dizer que sua lâmina esquerda está lenta. Meio passo.'), '...', 'Meio passo. Ele mediu.', 'Ele mandou você dizer porque de você eu escuto. Ele é esperto, o velho.', 'Valeu, irmão. Amanhã a esquerda vai estar mais rápida que a direita.') },
    { uma: true, linhas: L('Sabe o que eu mais gosto em você, irmão? Você não tenta ser o herdeiro.', 'Eu tento ser, todo dia. Cansa.', Z('Eu não sabia que dava para cansar disso.'), 'Dá. Mas não conta para o pai.') },
    { uma: true, linhas: L('Os guardas anotam quando a gente conversa. Viu? Aquele ali.', 'Deixa anotarem. Irmão é irmão.', 'Um dia eu vou ser o General e vou apagar essa regra. Primeira coisa.') },
    { linhas: L('Irmão.', 'Treinou hoje? Eu treinei duas vezes. Para compensar você.', 'Come mais. Você fica pequeno de propósito para eles subestimarem você. Eu sei.') },
  ];
  V.CONVERSAS.fz_familia = [
    { linhas: [['lider_ludo', 'Blade. A esquerda.'], ['fz_blade', 'Já sei, pai. Meio passo.'], ['lider_ludo', 'Então por que ainda está meio passo atrás?'], ['fz_blade', 'Porque eu estava esperando o Zero me alcançar.']] },
    { linhas: [['fz_blade', 'Pai, o Zero vai ao Torneio?'], ['lider_ludo', 'O Zero vai aonde for necessário.'], ['fz_blade', 'Isso é sim?'], ['lider_ludo', 'Isso é "coma a sua ceia".']] },
    { linhas: [['lider_ludo', 'Seu irmão aprende olhando. Você aprende fazendo.'], ['fz_blade', 'E o senhor?'], ['lider_ludo', 'Eu aprendo com os dois.']], repete: true },
    { linhas: [['fz_blade', 'Os guardas anotaram de novo que eu falei com o Zero.'], ['lider_ludo', 'Eu sei. Eu leio as anotações.'], ['fz_blade', 'E?'], ['lider_ludo', 'E nada. Por enquanto.']], repete: true },
  ];
  // os guardas Fozag comentam (o encontro é vigiado)
  V.FALAS.fz_guarda1 && V.FALAS.fz_guarda1.splice(V.FALAS.fz_guarda1.length - 1, 0, { uma: true, se: { flag: 'viu_blade_casa' }, linhas: L('O jovem senhor Blade falou com você à mesa. Está anotado.', 'Não é por mal. É o regulamento da Casa. Tudo se anota.') });

  // ====================================================================================================
  // Conselho: os seis reunidos (ao meio-dia), os mascarados e o escriba
  // ====================================================================================================
  V.CONVERSAS.or_conselho = [
    { linhas: [['lider_okoda', 'O Conselho está aberto.'], ['lider_vex', 'Os ranks deste ciclo estão legitimados. Doze novos Elites.'], ['lider_rokan', 'Dois deles são espiões de outro reino.'], ['lider_vex', 'Então dez.']] },
    { linhas: [['lider_drakar', '...'], ['lider_okoda', 'O General Drakar concorda.'], ['lider_ludo', 'O General Drakar não disse nada.'], ['lider_okoda', 'Exatamente.']] },
    { linhas: [['lider_bento', 'O selo do templo está firme. Rezei até o sol nascer.'], ['lider_rokan', 'E ouviu alguma coisa responder?'], ['lider_bento', 'Ouvi. Não conto aqui.'], ['lider_ludo', 'Dentro da Ordem, o passado não existe. O futuro, aparentemente, também não se conta.']], repete: true },
    { linhas: [['lider_rokan', 'O Sul.'], ['lider_ludo', 'O Sul é dos Fozag, por decreto.'], ['lider_rokan', 'Eu não disse o contrário.'], ['lider_okoda', 'Ninguém disse nada. Próximo assunto.']], repete: true },
    { linhas: [['lider_vex', 'O menino Fozag vai ao Torneio?'], ['lider_ludo', 'O menino Fozag vai aonde a Ordem precisar.'], ['lider_okoda', 'A Ordem precisa que ele vá.'], ['lider_drakar', '...Bom.']], repete: true },
  ];
  V.CONVERSAS.or_conselho.forEach((c) => { c.se = { presente: [...new Set(c.linhas.map((l) => l[0]))] }; });
  V.CONVERSAS.or_conselho.push({ se: { presente: ['cv_cavaleiro_desp', 'lider_okoda', 'lider_ludo'] }, repete: true, linhas: [['cv_cavaleiro_desp', 'Despachos do Rei para o Conselho. Três de rank B, um de rank S.'],
    ['lider_okoda', 'O de rank S fica com o General Fozag.'], ['lider_ludo', 'Aceito.'], ['cv_cavaleiro_desp', 'E os relatórios da semana voltam comigo ao castelo.']] });
  V.CONVERSAS.or_conselho.push({ se: { presente: ['cv_cavaleiro_desp', 'lider_vex'] }, repete: true, linhas: [['cv_cavaleiro_desp', 'General Vex, despacho do Rei: ranks a legitimar.'], ['lider_vex', 'Deixe na mesa. Os Sicários dividem e os soldados vão.']] });
  V.CONVERSAS.cv_despachos = [
    { se: { presente: ['lider_okoda', 'cv_cavaleiro_desp'] }, repete: true, linhas: [['cv_cavaleiro_desp', 'Majestade, os relatórios da Ordem.'], ['lider_okoda', 'Este arquiva. Este segue. Este... segue também, mas com outro General.'], ['cv_cavaleiro_desp', 'Ao Conselho, ao meio-dia.']] },
    { se: { presente: ['lider_okoda', 'cv_cavaleiro_desp'] }, repete: true, linhas: [['lider_okoda', 'O que diz o General Rokan?'], ['cv_cavaleiro_desp', 'Que não diz nada por escrito, Majestade.'], ['lider_okoda', 'Então arquive o papel em branco. É o relatório mais honesto da semana.']] },
    { se: { presente: ['lider_okoda'] }, repete: true, linhas: [['lider_okoda', 'Arquivar. Arquivar. Seguir. ...Arquivar.']] },
  ];
  if (R.cv_salao) R.cv_salao.entities.push({ type: 'roda', id: 'cv_despachos', tx: 46, ty: 10, raio: 6 });
  if (R[ORDEM]) R[ORDEM].entities.push({ type: 'roda', id: 'or_conselho', tx: 36, ty: 10, raio: 8 });
  if (R.fz_salao) R.fz_salao.entities.push({ type: 'roda', id: 'fz_familia', tx: 54, ty: 10, raio: 6 });
  V.CONVERSAS.fz_familia.forEach((c) => { c.se = { presente: ['lider_ludo', 'fz_blade'] }; });
  V.FALAS.cv_cavaleiro_desp = [
    { uma: true, linhas: L('Cavaleiro Real Theobald, do serviço de despachos.', 'O Rei manda, a Ordem executa. Eu levo o papel entre um e outro. Não leio. Nunca li.') },
    { uma: true, linhas: L('De manhã, os relatórios da Ordem chegam ao Rei. Ele separa: o que se arquiva e o que segue.', 'Ao meio-dia, eu levo o que segue ao Conselho. Os Generais dividem; os Sicários mascarados passam aos soldados. Depois, tudo volta para mim.') },
    { linhas: L('Despachos não esperam, menino.', 'Do castelo à Ordem, da Ordem ao castelo. Já gastei três cavalos.') },
  ];
  V.FALAS.or_mascarado = [{ linhas: L('O mascarado não responde. A máscara não tem boca.') }];
  V.FALAS.or_escriba = [
    { uma: true, linhas: L('Escriba do Conselho. Anoto o que os Generais dizem e esqueço o que ouço. As duas coisas são o meu trabalho.', 'O Conselho se reúne ao meio-dia, todos os dias. Antes e depois, cada General vem tratar dos seus assuntos.') },
    { uma: true, linhas: L('A Ordem foi fundada pelo General Fozag, com licença do Rei Okoda, para que os clãs nunca mais se enfrentassem como na Guerra Civil de 702. Monges, estrategistas e assassinos sagrados, guiados por Runas de Sangue.', 'Generais, Capitães, Elites e a Infantaria Mascarada. Os mascarados não falam. Não por regra: por costume.') },
    { linhas: L('Cada General entrega as próprias missões. Quem serve à Ordem é respeitado pela Guarda inteira.', 'Os Generais Fozag, Koani, Onsep, Boamek e o Controlador. O Grão-Liturgista vem rezar pelo selo; missões, só na catedral.') },
  ];
  V.CONVERSAS_RUA = V.CONVERSAS_RUA || {};
  V.CONVERSAS_RUA.ordem = [['O Conselho atrasou.', 'O General Fozag mandou relatório de novo.'], ['Rank X hoje?', 'Só se o Monarca assinar.'], ['...', '...']];

  // bônus de lore e o que os testes precisam saber
  if (V.LORE_BONUS) {
    V.LORE_BONUS.FALAS.push(...Object.keys(V.FALAS).filter((k) => /^(ludo|vex|rokan|drakar|okoda|bento)_|^fz_blade$|^or_/.test(k)));
    V.LORE_BONUS.MISSOES.push(...Object.keys(ordemDe));
  }
  V.CADEIAS_LIDERES = ordemDe;
})(window.V);
