(function () {
  'use strict';
  // Tela cheia no navegador (PC e celular). O .exe (Electron) e o .apk já abrem em tela cheia: aqui não fazem nada.
  // Navegadores só deixam entrar em tela cheia depois de um toque/clique/tecla do jogador, então o pedido sai no
  // primeiro gesto. No celular, se o sistema tirar a tela cheia (trocar de app, notificação), o próximo toque
  // devolve; no PC só o primeiro gesto pede (Esc/F11 continuam com o jogador).
  if (window.native || !/^https?:$/.test(location.protocol)) return;
  const d = document, el = d.documentElement;
  const toque = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  const cheia = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const pode = !!(el.requestFullscreen || el.webkitRequestFullscreen);
  let pediu = false;
  function pede() {
    if (!pode || cheia()) return;
    if (pediu && !toque) return;
    pediu = true;
    try {
      const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : el.webkitRequestFullscreen();
      Promise.resolve(p).then(() => {
        if (toque && screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
      }).catch(() => {});
    } catch (e) { /* navegador sem suporte (ex.: iPhone): segue normal */ }
  }
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) => d.addEventListener(ev, pede, { capture: true, passive: true }));
})();
