(function () {
  'use strict';
  // Tela cheia ao jogar o TCG no navegador (PC e celular).
  // Navegadores só deixam entrar em tela cheia num toque/clique do jogador. Então:
  //  - botões marcados com data-tela-cheia (ex.: ENTRAR NO TCG ONLINE no Lobby) pedem na hora;
  //  - nas telas de jogo (Online, Duelo, PvP, Campanha) o primeiro toque pede;
  //  - no celular, se o sistema tirar a tela cheia, o próximo toque numa tela de jogo devolve.
  // Fora das telas de jogo (Databook, galeria, manual) o site continua normal.
  const d = document, el = d.documentElement;
  const toque = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const cheia = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const pode = !!(el.requestFullscreen || el.webkitRequestFullscreen);
  const JOGO = /^#\/(online|duelo|pvp|campanha)/;
  let pediuAqui = false;
  function pede() {
    if (!pode || cheia()) return;
    try {
      const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen();
      Promise.resolve(p).catch(() => {});
    } catch (e) { /* sem suporte (ex.: iPhone): segue normal */ }
  }
  d.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('[data-tela-cheia]')) { pede(); return; }
    if (!JOGO.test(location.hash)) return;
    if (pediuAqui && !toque) return;     // no PC só uma vez por tela de jogo; Esc/F11 ficam com o jogador
    pediuAqui = true; pede();
  }, { capture: true, passive: true });
  window.addEventListener('hashchange', () => { if (!JOGO.test(location.hash)) pediuAqui = false; });
  window.TelaCheia = { pede, cheia };
})();
