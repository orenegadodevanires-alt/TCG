(function (V) {
  'use strict';
  // Fachadas pintadas para as casas que ainda eram montadas com painéis de parede lado a lado
  // (pedido do autor, 14/12/2026: enriquecer os itens do cenário). A vila do deserto ganhou
  // prédios de adobe pintados no Gemini (assets/construcoes/g_vila_*.webp); a Casa dos Sorvo e a
  // Casa dos Areal usam fachadas do próprio catálogo do autor. A porta de cada fachada cai
  // exatamente no ponto de entrada (centro da entidade), como nos prédios do catálogo.
  const NOVAS = {
    g_vila_troca: [777, 420],
    g_vila_casa_haddad: [754, 420],
    g_vila_quartel: [724, 420],
    g_vila_celeiro: [693, 420],
    g_vila_casa_familia: [694, 420],
    g_vila_casa_nahla: [672, 420],
  };
  // id da entidade -> [fachada, altura na tela]
  const CASAS = {
    casa_barracao: ['g_vila_troca', 250],
    casa_haddad: ['g_vila_casa_haddad', 220],
    casa_quartel: ['g_vila_quartel', 270],
    casa_trancada: ['g_vila_casa_familia', 220],
    casa_celeiro: ['g_vila_celeiro', 250],
    pv_doentes: ['g_vila_casa_nahla', 270],          // Casa de Nahla: era uma casa enxaimel de palha, fora do lugar no deserto
    porta_casa_sorvo: ['n_casa_enxaimel_simples', 270],
    porta_casa_areal: ['n_casa_palha_chamine', 250],
  };
  V.FACHADA_CASA = CASAS;

  function registra() {
    if (!V.CONSTRUCOES) return false;
    for (const [id, [w, h]] of Object.entries(NOVAS)) {
      if (!V.CONSTRUCOES[id]) V.CONSTRUCOES[id] = { file: id + '.webp', w, h, ay: h - 2, hj: 230, tipo: 'fachada', sub: 'casa', porta: { x: 0.5, w: 0.2 }, apoio: 'chao', origem: 'Gemini 14/12/2026' };
    }
    return true;
  }

  function instala() {
    const K = V.KINDS || (V.entities && V.entities.KINDS);
    if (!K || !K.casa || K.casa._fachadaVila || !registra()) return false;
    const draw0 = K.casa.draw;
    K.casa.draw = function (ctx, cam, G) {
      const f = CASAS[this.id];
      if (f && !this.forma && V.CONSTRUCOES[f[0]] && V.art && V.art.desenhaConstrucao &&
        V.art.desenhaConstrucao(ctx, f[0], this.x - cam.x, this.y - cam.y, f[1])) return;
      return draw0.call(this, ctx, cam, G);           // ainda carregando: a casa antiga cobre o quadro
    };
    K.casa._fachadaVila = true;
    if (K.predio && !K.predio._fachadaVila) {
      const dp0 = K.predio.draw; K.predio._fachadaVila = true;
      K.predio.draw = function (ctx, cam, G) {
        const f = CASAS[this.id];
        if (f && V.CONSTRUCOES[f[0]] && V.art && V.art.desenhaConstrucao && V.art.desenhaConstrucao(ctx, f[0], this.x - cam.x, this.y - cam.y, f[1])) return;
        return dp0.call(this, ctx, cam, G);
      };
    }
    // a sala já pede as fachadas ao entrar (sem o quadro de casa antiga piscando)
    const CO = V.construcoes;
    if (CO && CO.preparaSala && !CO._vila) {
      const p0 = CO.preparaSala; CO._vila = true;
      CO.preparaSala = function (room) {
        const n = p0.apply(this, arguments);
        for (const d of (room && room.entities) || []) if (CASAS[d.id]) CO.pede(CASAS[d.id][0]);
        return n;
      };
    }
    return true;
  }
  if (!instala()) { const t = setInterval(() => { if (instala()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
})(window.V = window.V || {});
