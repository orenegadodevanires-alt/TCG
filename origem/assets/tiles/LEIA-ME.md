# Cenário pintado

Esta pasta é **gerada**. Não edite à mão: rode as duas ferramentas abaixo.

## De onde vem

As folhas de peças do autor (ASSETS.zip, 23/10): várias peças por imagem, fundo magenta,
uma pasta por tipo de peça (chão, preenchimento, parede de fundo, plataforma, teto, colunas,
portas, janelas, escadas, decoração, água).

## Como refazer

```
python3 tools/pecas.py <pasta com as folhas> <pasta das peças>      # recorta cada peça com alfa
python3 tools/montar_cenarios.py <pasta das peças>                  # monta os conjuntos
```

`tools/pecas.py` tira o magenta (inclusive os degradês roxos e a franja do JPG), separa peças
encostadas e gera `indice.json`. `tools/montar_cenarios.py` tem a curadoria (`CONJUNTOS`):
qual folha vai para qual ambiente. Para trocar uma peça, mude a lista e rode de novo.

## O que cada conjunto tem

| arquivo | uso no jogo |
|---|---|
| `chao.webp` | faixa contínua do chão, periódica, superfície em y=40 |
| `chao_ini/fim.png` | pontas naturais nas beiradas de abismo |
| `massa.webp` | miolo do chão e do teto, 384x384, repete sem costura |
| `parede_N.webp` | painéis da parede do fundo (só salas internas) |
| `teto_N.webp` | o que pende do teto |
| `plat_N.png` | plataformas (encadeadas quando a plataforma é longa) |
| `prop_*.png/webp` | colunas, portas, janelas, escadas e restos |

`_comum/` tem a água animada das poças, as portas e a grade que funcionam no jogo e as
fachadas das casas da aldeia. O fundo da floresta vai para `assets/bg/floresta_0.webp`.

Conjuntos: deserto, rochas, abrigo, masmorra, ruinas, esgoto, caverna, lab, subsolo,
fortaleza, cidade, coliseu, estrada. Qual sala usa qual: `data/tilesets.js`.
O desenho fica em `src/cenario.js`. Sem esta pasta, o jogo volta à arte procedural.

## Conjuntos novos (expansão)

taverna, casa_cura, mansao, catedral, biblioteca, loja, ferraria, armazem_cidade, residencia, sede_ordem,
esgoto_cidade, laboratorio_cidade, fortaleza_casa, cidade_praca, cidade_alta, cidade_baixa, fazenda, estalagem:
gerados por `tools/montar_cenarios_novos.py` (folhas novas com prefixo `n`, sem mudar os nomes das antigas),
acrescentados ao fim do atlas. Detalhes em `docs/CONJUNTOS_NOVOS.md`.
