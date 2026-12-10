window.V = window.V || {};
// As 40 casas compráveis (versão 2.8.0; pedido em docs/pedidos/2.8.0_casas.txt). Lógica em src/casas.js.
//
// Cada casa é um lugar de verdade no mapa: fachada própria (nenhuma fachada se repete entre as 40), porta que
// abre o painel de compra enquanto ela está à venda (marcador vermelho) e a entrada depois de comprada (marcador
// verde), e um interior próprio montado pela categoria (tamanho, materiais, mobília e riqueza) com as cinco
// salas obrigatórias: quarto (cama: descansar e salvar), Arsenal (o mesmo de sempre, compartilhado), Depósito
// (o Armazém de sempre, compartilhado), Biblioteca (src/biblioteca.js) e sala de treino (o Treinador de roupa
// preta, a mesma loja de habilidades).
//
// Distribuição [produção]: vilarejos humildes e fronteira (Desfiladeiro, Provação, Oásis), as três Áreas de Caça a
// pé das Rotas (NUNCA nas da Torre de Caça, as do Capitão), a Fazenda e a Estrada Verde, as duas vilas das Rotas
// (Junco e Escarpa, da periferia ao centro), Valfendra e Aurea-Thal. Dois bairros novos, ligados por arcos a salas
// que já existiam, recebem as casas grandes que não cabiam nas ruas cheias: a Colina das Hortênsias (Valfendra,
// bairro nobre) e a Alameda dos Vitrais (Aurea-Thal).
//
// Economia (auditoria de 18/11/2026): a história dá ≈200 de ouro na etapa 50, ≈700 na 100 e ≈1.600 na 147; as
// peças mais caras das lojas custam 2–3 mil e as habilidades 500–1.400; as Áreas de Caça renascem e os materiais
// valem 3–20 cada. Então: a primeira cabana sai com o ouro do meio da história; as casas de vila pedem economia;
// solares, mansões e as três casas de altíssimo luxo são metas longas de caça e venda (a mesma moeda de sempre).
(function (V) {
  'use strict';
  V.CASAS_CAT = [
    null,
    { nome: 'Residência humilde', curta: 'humilde' },
    { nome: 'Casa popular', curta: 'popular' },
    { nome: 'Casa de trabalhador', curta: 'trabalhador' },
    { nome: 'Casa intermediária', curta: 'intermediária' },
    { nome: 'Residência confortável', curta: 'confortável' },
    { nome: 'Casa de comerciante', curta: 'comerciante' },
    { nome: 'Residência de família importante', curta: 'família importante' },
    { nome: 'Casa nobre', curta: 'nobre' },
    { nome: 'Mansão', curta: 'mansão' },
    { nome: 'Propriedade de altíssimo luxo', curta: 'altíssimo luxo' },
  ];

  // bairros novos (salas ao ar livre ligadas por um arco a uma sala que já existe)
  V.CASAS_BAIRROS = [
    { id: 'vf_hortensias', nome: 'Valfendra: Colina das Hortênsias', de: 'val_a', porta: 92, arco: 'n_arco_pedra', alt: 230, cen: 15,
      tiles: 'cidade_alta', bg: 'valfendra_dia', audio: 'valfendra', placa: 'COLINA DAS HORTÊNSIAS — casas à venda. Tratar na porta.' },
    { id: 'vb_alameda', nome: 'Aurea-Thal: Alameda dos Vitrais', de: 'vb_adro', porta: 22, arco: 'n_arco_triunfal', alt: 260, cen: 68,
      tiles: 'cidade_alta', bg: 'catedral_exterior', audio: 'igreja', placa: 'ALAMEDA DOS VITRAIS — residências do distrito sagrado.' },
  ];

  // [n, id, nome, sala, fachada, categoria, preço, altura da fachada, característica visual]
  const L = [
    [1, 'cs_cabana_ravina', 'Cabana da Ravina Rubra', 'desf_d', 'casa_cabana_01', 1, 180, 250, 'Toras com telhado de musgo; lenha empilhada na lateral'],
    [2, 'cs_cabana_cacador', 'Cabana do Caçador da Floresta Seca', 'rw_a2', 'casa_cabana_02', 1, 220, 250, 'Toras escuras, telhado de palha e um alpendre de lenha'],
    [3, 'cs_casinha_oasis', 'Casinha do Oásis', 'tp_oasis', 'n_casa_palha_pequena', 1, 260, 240, 'Casa baixa de palha sobre pedra, porta única'],
    [4, 'cs_celeiro_ruinas', 'Celeiro-Casa das Ruínas', 're_a1', 'n_casa_celeiro', 1, 300, 270, 'Celeiro de tábuas virado moradia, portão de carga'],
    [5, 'cs_toras_acampamento', 'Casa de Toras do Acampamento', 'desf_d', 'casa_madeira_01', 2, 420, 250, 'Casa comprida de toras, duas janelas e varanda'],
    [6, 'cs_casa_duelos', 'Casa da Praça dos Duelos', 'prov_d', 'n_casa_enxaimel_simples', 2, 480, 260, 'Enxaimel simples de telhado escuro'],
    [7, 'cs_dupla_provacao', 'Casa Dupla da Provação', 'prov_d', 'n_casa_celeiro_dupla', 2, 540, 250, 'Duas alas de palha e telha lado a lado'],
    [8, 'cs_torreta_ninhos', 'Torreta dos Ninhos', 're_a2', 'n_casa_escada_sino', 2, 600, 300, 'Casa estreita de dois andares com sineta e escada externa'],
    [9, 'cs_casa_alta_fazenda', 'Casa Alta da Fazenda', 'ef_fazenda', 'casa_madeira_02', 3, 750, 320, 'Sobrado de madeira entalhada com porta em arco'],
    [10, 'cs_chamine_arrabalde', 'Casa da Chaminé do Arrabalde', 'rw_v1', 'n_casa_palha_chamine', 3, 820, 290, 'Palha dourada, chaminé de tijolo e base de pedra'],
    [11, 'cs_sobrado_barqueiros', 'Sobrado dos Barqueiros', 'rw_v2', 'n_casa_palha_sobrado', 3, 900, 290, 'Sobrado de palha com sacada de madeira'],
    [12, 'cs_tres_corpos', 'Casa dos Três Corpos', 're_v1', 'n_casa_tres_corpos', 3, 980, 280, 'Três telhados de alturas diferentes, ardósia e palha'],
    [13, 'cs_pedra_praca_junco', 'Casa de Pedra da Praça', 'rw_v3', 'casa_pedra_01', 4, 1300, 270, 'Pedra cinza, telhado de palha, flores e janela redonda'],
    [14, 'cs_enxaimel_pedra_junco', 'Casa do Enxaimel sobre Pedra', 'rw_v1', 'n_casa_enxaimel_pedra', 4, 1450, 260, 'Andar de enxaimel sobre base de pedra rústica'],
    [15, 'cs_cordas_vermelha', 'Casa das Cordas', 're_v2', 'casa_enxaimel_08', 4, 1600, 290, 'Enxaimel largo com portão de carroça'],
    [16, 'cs_casa_longa_terraco', 'Casa Longa do Terraço', 'val_d', 'n_casa_longa', 4, 1900, 280, 'Fachada comprida com seis portas e telhado contínuo'],
    [17, 'cs_telhado_rubro', 'Casa do Telhado Rubro', 'rw_v4', 'casa_enxaimel_02', 5, 2200, 290, 'Telhas vermelhas, alpendre de ferreiro e enxaimel claro'],
    [18, 'cs_ardosia_pastores', 'Casa de Ardósia dos Pastores', 're_v3', 'casa_enxaimel_03', 5, 2450, 270, 'Ardósia azul, duas alas e janelas de treliça'],
    [19, 'cs_sobrado_escada_mirante', 'Sobrado da Escada do Mirante', 're_v4', 'n_casa_sobrado_escada', 5, 2700, 300, 'Escada externa, sacada coberta e dois telhados'],
    [20, 'cs_enxaimel_estrada', 'Casa Azul da Estrada Verde', 'est_b', 'casa_enxaimel_01', 5, 2950, 290, 'Telhado azul de ardósia, janelas altas e cerca de jardim'],
    [21, 'cs_sobrado_mercado_junco', 'Sobrado do Mercado do Junco', 'rw_centro', 'n_sobrado_loja', 6, 3400, 290, 'Loja no térreo e escada para a casa de cima'],
    [22, 'cs_sobrado_feira_alta', 'Sobrado Duplo da Feira Alta', 're_centro', 'n_sobrado_duplo', 6, 3700, 310, 'Dois sobrados geminados de enxaimel escuro'],
    [23, 'cs_sobrado_portoes', 'Sobrado dos Portões do Coliseu', 'col_a', 'casa_enxaimel_05', 6, 4000, 320, 'Enxaimel alto com relógio e porta de carvalho'],
    [24, 'cs_sobrado_triplo_cidade', 'Sobrado Triplo da Cidade Grande', 'val_a', 'n_sobrado_triplo', 6, 4400, 290, 'Três fachadas de comerciante numa linha só'],
    [25, 'cs_casa_aprendizes', 'Casa de Pedra dos Aprendizes', 'val_c', 'casa_pedra_02', 7, 5200, 320, 'Torre de chaminé, vitral e pátio com fonte'],
    [26, 'cs_casa_gabletes', 'Casa dos Gabletes', 'val_c', 'casa_enxaimel_06', 7, 5800, 320, 'Gabletes escalonados de tijolo e duas torrinhas'],
    [27, 'cs_casarao_terraco', 'Casarão de Pedra do Terraço', 'val_d', 'n_casarao_pedra', 7, 6400, 330, 'Pedra escura, porta dupla em arco e lampiões'],
    [28, 'cs_pedra_dupla_adro', 'Casa de Pedra Dupla do Adro', 'vb_adro', 'n_casa_pedra_dupla', 7, 7000, 300, 'Duas portas em arco e janelas de ferro batido'],
    [29, 'cs_casa_alto_junco', 'Casa Alta do Junco', 'rw_v4', 'casa_enxaimel_07', 7, 7600, 320, 'Enxaimel escuro de três andares sobre pedra'],
    [30, 'cs_moinho_barqueiros', 'Moinho-Casa dos Barqueiros', 'rw_v2', 'casa_enxaimel_04', 8, 9000, 320, 'Casa nobre com roda d’água e torrezinha de sino'],
    [31, 'cs_torre_vitrais', 'Casa-Torre dos Vitrais', 'vb_alameda', 'n_casa_torre_pedra', 8, 10000, 330, 'Torre de pedra ameada ligada a uma casa comprida'],
    [32, 'cs_solar_vitrais', 'Solar da Alameda', 'vb_alameda', 'mansao_enxaimel_01', 8, 11000, 330, 'Solar de enxaimel sobre muralha com torreão'],
    [33, 'cs_palacete_adro', 'Palacete do Adro', 'vb_adro', 'mansao_gotica_04', 8, 12000, 320, 'Palacete gótico de pedra clara e arco de entrada'],
    [34, 'cs_mansao_balcoes', 'Mansão dos Balcões', 'vb_alameda', 'mansao_gotica_03', 9, 14000, 340, 'Três andares de balcões de pedra e escadaria'],
    [35, 'cs_mansao_torre_hortensias', 'Mansão da Torre', 'vf_hortensias', 'mansao_torre_01', 9, 16000, 340, 'Torre de menagem, pórtico de colunas e ala de enxaimel'],
    [36, 'cs_mansao_chamines', 'Mansão das Chaminés', 'vb_alameda', 'mansao_industrial_01', 9, 18000, 380, 'Tijolo vermelho, dezenas de chaminés e terraços'],
    [37, 'cs_mansao_rendada', 'Mansão Rendada', 'vf_hortensias', 'mansao_gotica_02', 9, 20000, 340, 'Pedra rendada em gótico flamejante e capela anexa'],
    [38, 'cs_palacio_hortensias', 'Palácio das Hortênsias', 'vf_hortensias', 'mansao_gotica_01', 10, 26000, 330, 'Palácio inteiro: alas, torre de relógio e jardins'],
    [39, 'cs_estufa_hortensias', 'Mansão da Estufa', 'vf_hortensias', 'mansao_estufa_01', 10, 30000, 300, 'Mansão de vidro e ferro com estufa de vitrais violeta'],
    [40, 'cs_torre_relogio_hortensias', 'Mansão da Torre do Relógio', 'vf_hortensias', 'mansao_gotica_05', 10, 34000, 400, 'Torre gótica de relógio, estufa e muros de pedra'],
  ];
  V.CASAS = L.map(([n, id, nome, sala, fachada, cat, preco, alt, visual]) => ({ n, id, nome, sala, fachada, cat, preco, alt, visual }));
})(window.V);
