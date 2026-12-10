window.V = window.V || {};
// Itens do jogo. type: food | water | doc | key | weapon | tool | quest
V.ITEMS = {
  bolsa:    { name: 'Bolsa de Couro', type: 'quest', desc: 'Uma bolsa velha, mas resistente. Libera seis espaços de carga.' },
  carne:    { name: 'Carne Crua', type: 'food', food: 22, desc: 'Carne de criatura do deserto. Sacia a fome, mas é pesada.' },
  carne_assada: { name: 'Carne Assada', type: 'food', food: 38, desc: 'Preparada na fogueira.' },
  agua:     { name: 'Cantil de Água', type: 'water', water: 40, desc: 'Água do deserto.' },
  pao:      { name: 'Pão Duro', type: 'food', food: 25, desc: 'Dado por Rayden.' },
  peixe_defumado: { name: 'Peixe Defumado', type: 'food', food: 30, desc: 'Seco e salgado. Dá sede.', thirst: -6 },
  nozes:    { name: 'Punhado de Nozes', type: 'food', food: 14, desc: 'Pouco, mas leve.' },
  frutas_secas: { name: 'Frutas Secas', type: 'food', food: 18, desc: 'Doces e murchas. Um pouco de água ainda vive nelas.', water: 6 },
  raiz_assada: { name: 'Raiz Assada', type: 'food', food: 20, desc: 'Raiz do deserto cozida na brasa.' },
  cacto:    { name: 'Cacto Carnudo', type: 'food', food: 14, desc: 'Polpa amarga de cacto do deserto. Pouco, mas mata a fome.' },
  artefato_fozag: { name: 'Artefato Fozag', type: 'quest', desc: 'Peça de metal escuro com o selo do clã. Estava lacrada há anos.' },
  katana_rubi_quebrada: { name: 'Katana Rubi (quebrada)', type: 'quest', desc: 'A lâmina rubra partida em duas. Um ferreiro pode refazê-la, por um preço.' },
  chave_fozag: { name: 'Chave Fozag', type: 'key', desc: 'Chave escura com o selo do clã. Não serve em nenhuma porta que Zero conheça.' },
};

// Documentos que o jogador pode ler (e rever no diário). Texto original do jogo;
// só afirma o que o roteiro e os dossiês já estabelecem.
V.DOCS = {
  relatorio_posto: {
    title: 'Relatório do Posto — Sujeito 0',
    lines: [
      'POSTO FOZAG DE DESCARTE — REGISTRO INTERNO',
      '',
      'Sujeito 0 liberado no campo conforme o protocolo de sobrevivência.',
      'Sem armas. Sem suprimentos. Sem contato.',
      '',
      'Observar: resposta ao calor, à sede e aos predadores.',
      'Não intervir. Não informar o Sujeito 0 sobre a natureza do programa.',
      '',
      'Recolher o relatório de cada ciclo ao Posto.',
      'O Sujeito 0 não deve ser chamado pelo nome.',
    ],
  },
};

// Materiais de ofício: contados em G.S.mats, não ocupam espaço na bolsa.
V.MATS = {
  osso: { name: 'Osso Grande' },
  engrenagem: { name: 'Engrenagem Fozag' },
};
V.DOCS.registro_formacao = {
  title: 'Registros de Formação — Dois Caminhos',
  lines: [
    'FOZAG — QUADRO DE FORMAÇÃO INTERNA',
    '',
    'Sujeito 1: integrado à formação interna. Treino militar supervisionado, alojamento e rotação de patrulha.',
    'Sujeito 0: mantido no programa de sobrevivência. Sem alojamento. Sem patrulha. Sem contato com o Sujeito 1.',
    '',
    'Os dois foram criados por caminhos diferentes. Manter assim.',
    'Qualquer encontro entre eles deve ser registrado e interrompido.',
  ],
};

V.DOCS.ordens_general = {
  title: 'Ordens do General',
  lines: [
    'FOZAG — ORDEM INTERNA N.º 114',
    '',
    'A aldeia dos exilados fica sob tolerância do clã enquanto fornecer víveres ao posto.',
    'Qualquer exilado capaz de portar arma pode ser requisitado para serviço.',
    'Não distribuir armas. Não distribuir nomes.',
    '',
    'Assinado: Ludo Fozag, General.',
  ],
};
V.DOCS.relatorio_agnes = {
  title: 'Supervisão Científica — Relatório',
  lines: [
    'SUPERVISÃO CIENTÍFICA — ACOMPANHAMENTO DE CAMPO',
    '',
    'Observações do ciclo anterior entregues ao laboratório.',
    'Peso, estatura e reflexos dentro do previsto para a idade.',
    'Recomendação: manter o protocolo de sobrevivência sem alterações.',
    '',
    'Rubrica: A. Fozag.',
  ],
};
V.DOCS.ordem_missao = {
  title: 'Ordem de Missão — Setor Leste',
  lines: [
    'FOZAG — ORDEM DE PATRULHA',
    '',
    'Designados: dois exilados da aldeia (Rayden e o garoto do deserto).',
    'Destino: observatório do setor leste. Reconhecimento e retorno.',
    'Equipamento: o que carregarem. Suprimentos: nenhum.',
    '',
    'Não é necessário relatar baixas.',
  ],
};

V.DOCS.registro_observacao = {
  title: 'Registro de Observação — Setor Leste',
  lines: [
    'FOZAG — COMPLEXO DE OBSERVAÇÃO, SETOR LESTE',
    '',
    'Soltura de criaturas na trilha: confirmada às 04h. Iscas renovadas.',
    'Sujeito 0 acompanhado por exilado não designado. Registrar a reação do Sujeito 0 à ameaça ao companheiro.',
    'Frequência cardíaca, tempo de resposta e escolha de alvo: anotar.',
    '',
    'Não intervir antes do limite de segurança.',
    'O limite de segurança é decisão do observador.',
  ],
};

V.MATS.peca_portao = { name: 'Peça do Portão' };
V.DOCS = V.DOCS || {};
V.MATS.simbolo = { name: 'Símbolo de Pedra' };
V.MATS.garra = { name: 'Garra de Criatura' };
V.DOCS.manifesto_caravana = {
  title: 'Manifesto da Caravana',
  lines: [
    'CARAVANA DE ABASTECIMENTO — MANIFESTO',
    '',
    'Carga: grãos, água lacrada, caixas seladas do setor científico.',
    'Escolta reduzida por ordem do comando. Rota alterada duas vezes.',
    '',
    'Anotação a lápis: "Fomos desviados para as Dunas. Ninguém avisou que havia ninho."',
  ],
};
V.DOCS.acompanhamento_fisico = {
  title: 'Acompanhamento Físico do Sujeito 0',
  lines: [
    'SUPERVISÃO CIENTÍFICA — ACOMPANHAMENTO FÍSICO',
    '',
    'Sujeito 0, ciclo 7: massa corporal abaixo da curva. Resistência à fome acima do esperado.',
    'Reflexos e imitação de movimento: progressão contínua.',
    'Recomendação: manter escassez controlada. Não alterar o programa.',
    '',
    'Rubrica: A. Fozag.',
  ],
};

V.DOCS.diario_cacador = {
  title: 'Diário de um Caçador',
  lines: [
    'Quarto dia nas cavernas. Os rastros descem, nenhum sobe.',
    'O cheiro é o primeiro aviso: carne velha e fungo doce.',
    'Larguei a carga para andar mais leve. Idiota. Agora não sei voltar.',
    'Há mais de uma espécie aqui. Uma delas cuida das outras.',
    'Se alguém achar isto: não carregue mais do que consegue largar.',
  ],
};

// ---- Cenário 08: Laboratório Fozag (texto original; só afirma o que o roteiro estabelece) ----
V.MATS.fusivel = { name: 'Fusível Fozag' };
V.DOCS.exp0 = {
  title: 'Ficha de Contenção — Experimento Nº 0',
  lines: [
    'SETOR DE CONTENÇÃO — FICHA RESTRITA',
    '',
    'Experimento Nº 0: desenvolvimento em curso, fase de campo concluída.',
    'Resposta ao ambiente acima do previsto. Aprendizado por observação: confirmado.',
    '',
    'ATENÇÃO À EQUIPE: o sujeito NÃO deve ler o próprio registro.',
    'NÃO LEIA O NOME. Quem o chamar pelo nome responde ao General.',
    '',
    '[o campo "nome" foi raspado da folha]',
  ],
};
V.DOCS.ordens_ludo = {
  title: 'Despacho — Ludo Fozag',
  lines: [
    'DESPACHO INTERNO — L. FOZAG',
    '',
    'O Setor de Contenção responde a mim. Cronograma mantido.',
    'Cada falha vira dado; cada dado vira método.',
    'Peças do Campo de Descarte devem retornar ao laboratório após o uso.',
    '',
    'Não aceito relatórios que tratem os sujeitos como pessoas.',
    'Quem tiver dúvida sobre o projeto pode pedir transferência para o deserto.',
  ],
};
V.DOCS.registro_agnes_lab = {
  title: 'Notas de Laboratório — Agnes Fozag',
  lines: [
    'NOTAS DE BANCADA — A. FOZAG',
    '',
    'Marcadores de resistência: dentro da curva, e depois fora dela.',
    'Revisei os protocolos de campo que eu mesma escrevi.',
    'A coleta é tecnicamente impecável.',
    '',
    'Anotação à margem, outra tinta: "Isso é aceitável?"',
  ],
};
V.DOCS.falhas_lab = {
  title: 'Registro de Tentativas — Séries Anteriores',
  lines: [
    'SÉRIES ANTERIORES — RESULTADOS',
    '',
    'Série A: cessação em 3 dias.',
    'Série B: crescimento sem coordenação.',
    'Série C: fusão de tecidos entre unidades vizinhas.',
    'Série D: ver Cela 9 (contenção reforçada).',
    '',
    'Nenhuma série anterior chegou à fase de campo.',
    'O Experimento Nº 0 é a primeira que chegou.',
  ],
};
V.DOCS.registro_lab_1 = {
  title: 'Arquivo Condenado I — Cronograma',
  lines: ['ARQUIVO A SER INCINERADO', '', 'Cronograma do programa: do Posto de Descarte ao Setor de Contenção.', 'Destruir após cópia mestra. Cópia mestra: General.'],
};
V.DOCS.registro_lab_2 = {
  title: 'Arquivo Condenado II — Transferências',
  lines: ['ARQUIVO A SER INCINERADO', '', 'Transferências de sujeitos entre o Setor de Contenção e o Posto.', 'Lista de cinco nomes. Todos riscados, exceto o último, apenas numerado: 0.'],
};
V.DOCS.registro_lab_3 = {
  title: 'Arquivo Condenado III — Protocolo de Sigilo',
  lines: ['ARQUIVO A SER INCINERADO', '', 'Ordem do General: nenhuma prova do Setor de Contenção pode sair do complexo.', 'Queimar tudo. Se necessário, queimar o setor inteiro.'],
};

// ---- Cenário 09: Ruínas do Sul / Ecos Minaga. Só insinuações; Zero nunca entende o que lê. ----
V.MATS.simbolo_final = { name: 'Símbolo Dourado Quebrado' };
V.DOCS.tessy_nome = {
  title: 'Registro de Entrada — Folha Rasgada',
  lines: [
    'REGISTRO DE ENTRADA — SUJEITO Nº 0',
    '',
    'Origem: [ilegível]',
    'Mãe: Tessy',
    'Pai: [a folha está rasgada aqui]',
    '',
    'Observações: a criança reage à pedra. Não há explicação técnica.',
    '[o restante da folha foi arrancado]',
  ],
};
V.DOCS.documento_rasgado = {
  title: 'Metade de um Registro',
  lines: [
    'REGISTRO — METADE SUPERIOR',
    '',
    'O mesmo papel, a mesma letra. A borda inferior foi arrancada à mão,',
    'em diagonal, como se alguém tivesse levado a outra metade consigo.',
    '',
    'Resta uma única linha inteira: "A outra metade responde a quem sobreviver."',
  ],
};
V.DOCS.inscricao_campo = {
  title: 'Inscrição Sob o Campo',
  lines: [
    'Gravada na pedra, em letras que não são dos Fozag:',
    '',
    'O que foi jogado fora também foi guardado.',
    '',
    'Abaixo, um símbolo dourado igual ao das ruínas. Ele esquenta sob a mão de Zero.',
  ],
};

// ---- Cenário 10: Desfiladeiro Rubro ----
V.DOCS.aprovacao_zero = {
  title: 'Relatório de Aprovação — Sujeito 0',
  lines: [
    'RELATÓRIO DE CAMPO — DESFILADEIRO RUBRO',
    '',
    'Sujeito 0 conduziu o grupo de iniciados sem perdas.',
    'Desempenho acima dos oficiais de sua faixa. Método: observar, depois agir.',
    '',
    'Recomendação do Oficial: considerar o Sujeito 0 como possível representante',
    'do clã em missões externas. Aguardando parecer superior.',
  ],
};
V.DOCS.transferencia_blade = {
  title: 'Ordem de Transferência — Blade',
  lines: [
    'ORDEM DE TRANSFERÊNCIA',
    '',
    'Blade Fozag: transferido do treinamento de campo para o programa de formação',
    'da Fortaleza. Currículo próprio: armas, tática, etiqueta do clã.',
    '',
    'Não cruzar com o programa do Setor de Contenção.',
    'Os dois currículos não devem se comunicar.',
  ],
};

// ---- Cenário 11: Fortaleza das Sombras Esquecidas — Exterior ----
V.DOCS.herdeiro_blade = {
  title: 'Registro de Linhagem — Blade Fozag',
  lines: [
    'LIVRO DE LINHAGEM — CASA FOZAG',
    '',
    'Blade Fozag. Filho legítimo da casa. Herdeiro do comando.',
    'Currículo: armas, tática, etiqueta, História do Clã.',
    '',
    'Observação ao instrutor: não expor o herdeiro ao Setor de Contenção.',
    'Ele não deve saber do que sustenta o seu nome.',
  ],
};
V.DOCS.experimento_ciclo9 = {
  title: 'Relatório de Ciclo 9 — Experimento Nº 0',
  lines: [
    'RELATÓRIO DE CICLO — EXPERIMENTO Nº 0',
    '',
    'Massa muscular: acima da curva. Tempo de cicatrização: acima da curva.',
    'Resposta a estímulo de combate: imitação espontânea, confirmada.',
    'Comportamento social: reservado. Registrar como esperado.',
    '',
    'O experimento continua a superar as previsões da equipe.',
    'Recomenda-se manter o termo "experimento" nos registros externos.',
  ],
};
V.DOCS.ordem_ludo = {
  title: 'Autorização do General',
  lines: [
    'AUTORIZAÇÃO DE ACESSO — ALA INFERIOR',
    '',
    'Por ordem do General, o portador (Sujeito 0) está autorizado',
    'a descer aos níveis inferiores da Fortaleza, sob escolta.',
    '',
    'Assinado: L. Fozag.',
    '(a assinatura de Ludo é firme; a do General, apenas um selo vermelho)',
  ],
};
V.DOCS.registro_agnes_nasc = {
  title: 'Registro de Agnes — Berço',
  lines: [
    'ANOTAÇÕES DE A. FOZAG — BERÇO, NÍVEL INFERIOR',
    '',
    'Data: [ilegível]',
    'Procedimento realizado conforme o protocolo. A criança respira.',
    'A mãe... [a margem esquerda foi arrancada]',
    '',
    'O corte é limpo e diagonal. Combina com a borda do papel rasgado que Zero guarda.',
  ],
};

// ---- Cenário 12: Fortaleza Fozag — Subsolo ----
V.DOCS.projeto_mimetismo = {
  title: 'Projeto Mimetismo — Fragmentos Técnicos',
  lines: [
    'PROJETO MIMETISMO — NOTAS DE EQUIPE (FRAGMENTOS)',
    '',
    'Hipótese: o sujeito reproduz técnicas observadas sem instrução formal.',
    'A causa NÃO é atribuída à criação. A causa é da origem.',
    '',
    '[três páginas ausentes]',
    '',
    'Conclusão provisória: a vantagem é herdável. A cópia mestra fica com o General.',
  ],
};
V.DOCS.sangue_minaga = {
  title: 'Anexo Biológico — Material de Outra Linhagem',
  lines: [
    'ANEXO BIOLÓGICO — RESTRITO',
    '',
    'O Experimento Nº 0 foi concebido com material da linhagem Minaga.',
    'Os Fozag não possuem tal vantagem por conta própria.',
    '',
    'Origem do material: obtida. Meios: não registrar.',
    'Recomenda-se não ensinar ao sujeito o nome da linhagem.',
  ],
};
V.DOCS.tessy_projeto = {
  title: 'Ficha de Material — Tessy Minaga',
  lines: [
    'FICHA DE MATERIAL — PROJETO',
    '',
    'Nome: Tessy Minaga.',
    'Situação: sob custódia do Setor de Contenção durante a concepção.',
    'Observação da equipe: "ela perguntou, todos os dias, onde estava a criança".',
    '',
    '[a ficha termina aqui; o resto foi apagado com tinta]',
  ],
};
V.DOCS.parecer_decisao = {
  title: 'Parecer dos Líderes — A Decisão',
  lines: [
    'PARECER — AVALIAÇÃO FINAL DO EXPERIMENTO Nº 0',
    '',
    'Combate: aprovado. Resistência: aprovado. Estratégia: aprovado. Sobrevivência: aprovado.',
    'Conclusão: o sujeito está próximo de estar preparado para representar o clã.',
    'Próxima fase: seleção final. Aguardar o ciclo seguinte.',
  ],
};

// ---- Cenário 13: Terras de Provação Fozag ----
V.DOCS.selecao_valfendra = {
  title: 'Ordem de Seleção — Representante em Valfendra',
  lines: [
    'ORDEM DE SELEÇÃO — TORNEIO DE VALFENDRA',
    '',
    'Após o Último Teste, o Experimento Nº 0 é designado Representante Fozag.',
    'Deverá partir com a caravana do clã para Valfendra, sob supervisão.',
    '',
    'O sujeito é um representante, não um herdeiro.',
    'Registrar: o clã tem agora duas armas, e apenas uma pode ser mostrada.',
  ],
};

// ---- Cenário 14: Estrada de Valfendra ----
V.DOCS.lista_chegada = {
  title: 'Lista de Chegada — Torneio de Valfendra',
  lines: [
    'LISTA DE CHEGADA — TORNEIO DE VALFENDRA',
    '',
    'Delegações já registradas na capital:',
    '  Clã Koani — Kael (representante), comitiva de 6.',
    '  Clã Fozag — comitiva de apoio e aprendizes.',
    '           Blade Fozag (aprendiz). Chegou ontem, com o instrutor.',
    '  Casa Boamek — organização e arbitragem.',
    '',
    'O representante Fozag ainda não se apresentou à mesa de inscrição.',
  ],
};
