window.V = window.V || {};
// Conteúdo do mundo vivo e da expansão (dados lidos por src/vida.js, src/missoes.js, src/economia.js).
//   V.HORARIOS        estabelecimentos: abre/fecha (ou turnos), quem atende, texto de ausência
//   V.ROTINAS         onde cada NPC está em cada hora (sala e posição; 'casa' = fora de cena)
//   V.FALAS           falas por condição (primeira que vale é a dita)
//   V.CONVERSAS       conversas ambientes (rumores que levam a descobertas reais)
//   V.OBRAS           construções progressivas (estágios pelo relógio do jogo)
//   V.EVENTOS_MUNDO   acontecimentos (caravana, mercadorias especiais...)
//   V.LOJAS           lojas (as de armas são geradas em data/armas_fontes.js)
//   V.MISSOES         as 96 missões novas (N01-N96) e as encomendas ao ferreiro (geradas)
V.HORARIOS = V.HORARIOS || {};
V.ROTINAS = V.ROTINAS || {};
V.FALAS = V.FALAS || {};
V.CONVERSAS = V.CONVERSAS || {};
V.OBRAS = V.OBRAS || {};
V.EVENTOS_MUNDO = V.EVENTOS_MUNDO || {};
V.LOJAS = V.LOJAS || {};
V.MISSOES = V.MISSOES || {};
