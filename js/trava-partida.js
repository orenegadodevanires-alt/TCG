/* Trava de partida (17/12/2026). Carregado ANTES de todos os outros scripts (o ouvinte de troca de página
   precisa ser o primeiro).
   Durante uma partida (Duelo contra a IA, PvP/IA online, missão da Guerra dos Clãs), qualquer saída pergunta
   "Abandonar a partida?":
     - links do menu, voltar do navegador, voltar do celular (app), atalhos → janela própria do jogo;
     - fechar a aba ou recarregar → aviso do navegador (o texto é do navegador);
   Abandonar = perder a partida (online: o servidor registra a desistência). Quem fecha o jogo sem abandonar
   não volta para a partida: ao voltar, ela é encerrada como abandono e começa uma nova (ver online.js).
   Cada jogo registra a partida com TRAVA_PARTIDA.registrar({ rota, titulo, texto, abandonar, aoFechar }) e
   tira com TRAVA_PARTIDA.limpar(). O confirm() do navegador não é usado: dentro do app Android ele não aparece. */
(function () {
  'use strict';
  const T = (window.TRAVA_PARTIDA = { ativa: null });
  let hrefAtual = location.href;
  let aberta = null;                  // janela de pergunta aberta

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // janela própria: resolve true (sim) ou false (não / Esc / voltar do celular)
  T.perguntar = (titulo, texto, sim, nao) => new Promise((ok) => {
    if (aberta) aberta(false);
    const d = document.createElement('div');
    d.className = 'trava-partida';
    d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', titulo);
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:18px;' +
      'background:rgba(4,3,8,.78);backdrop-filter:blur(3px);font-family:inherit';
    d.innerHTML = `<div style="max-width:380px;width:100%;background:linear-gradient(#1c1510,#110d09);border:2px solid #c9a24a;border-radius:16px;padding:22px 20px;text-align:center;color:#f3e6c4;box-shadow:0 0 34px rgba(201,162,74,.3)">
      <div style="font-size:38px;line-height:1">🏳️</div>
      <h2 style="margin:10px 0 8px;font-size:21px;color:#ffd77a">${esc(titulo)}</h2>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.45">${esc(texto)}</p>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <button type="button" data-r="nao" class="btn" style="min-width:140px">${esc(nao || 'Continuar jogando')}</button>
        <button type="button" data-r="sim" class="btn sec" style="min-width:140px;border-color:#d0563c;color:#ffb3a3">${esc(sim || 'Abandonar')}</button>
      </div></div>`;
    const fim = (r) => {
      if (aberta !== fim) return;
      aberta = null; d.remove(); document.removeEventListener('keydown', tecla, true); ok(r);
    };
    const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fim(false); } };
    aberta = fim;
    d.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-r]');
      if (b) fim(b.dataset.r === 'sim'); else if (e.target === d) fim(false);
    });
    document.addEventListener('keydown', tecla, true);
    document.body.appendChild(d);
    const bNao = d.querySelector('[data-r="nao"]'); if (bNao) bNao.focus();
  });
  T.perguntando = () => !!aberta;

  T.registrar = (p) => { T.ativa = p; };
  T.limpar = (p) => { if (!p || T.ativa === p) T.ativa = null; };

  // pergunta e, se o jogador abandonar, registra a derrota e segue para "depois"
  T.pedirSaida = async (depois) => {
    const A = T.ativa;
    if (!A) { if (depois) depois(); return true; }
    const ok = await T.perguntar(A.titulo || 'Abandonar a partida?',
      A.texto || 'Se sair agora, você perde esta partida. Quando voltar, começa uma partida nova.',
      A.sim || 'Abandonar e sair', 'Continuar jogando');
    if (!ok) return false;
    if (T.ativa === A) {
      T.ativa = null;
      try { await A.abandonar(); } catch (e) { console.error('abandonar', e); }
    }
    if (depois) depois();
    return true;
  };

  // troca de página (links, voltar do navegador, location.hash = …) no meio da partida
  window.addEventListener('hashchange', (e) => {
    const A = T.ativa;
    if (!A || A.rota.test(location.hash)) { hrefAtual = location.href; return; }
    e.stopImmediatePropagation();                       // as outras telas não reagem: continua na partida
    const destino = location.href;
    history.replaceState(history.state, '', hrefAtual);
    T.pedirSaida(() => { if (location.href !== destino) location.href = destino; });
  });

  // fechar a aba / recarregar: o navegador mostra o aviso dele; se sair mesmo, conta como abandono
  window.addEventListener('beforeunload', (e) => {
    if (!T.ativa) return;
    e.preventDefault(); e.returnValue = '';
    return '';
  });
  window.addEventListener('pagehide', () => {
    const A = T.ativa; if (!A) return;
    T.ativa = null;
    try { if (A.aoFechar) A.aoFechar(); } catch (e) { /* a página está fechando */ }
  });
})();
