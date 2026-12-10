/* Abertura Alien Gang Games — a mesma de O Renegado de Vaníres: A Origem (src/abertura.js do jogo).
   Logo oficial centralizado sobre preto, com o áudio original. A linha do tempo é o próprio relógio do áudio:
   fade in no começo, fade out no trecho final, fim no evento 'ended' (duração real do arquivo, nunca fixa).
   Navegador comum não deixa tocar som sem um gesto: aparece "Toque para começar" e a abertura sai sincronizada.
   No site: uma vez por sessão do navegador; quem já assistiu inteira uma vez pode pular (Esc ou o botão). */
(function () {
  'use strict';
  const LOGO = 'assets/lobby/aliengang_intro.webp', AUDIO = 'assets/lobby/intro_logo.mp3';
  const FADE_IN = 1.2, FADE_OUT = 1.4, RESERVA = 7.8;
  const viu = () => { try { return localStorage.getItem('ag_abertura_vista') === '1'; } catch (e) { return false; } };
  function precisa() {
    if (document.body.classList.contains('embed') || /[?&]embed/.test(location.search)) return false;
    if (/[?&](code|error)=/.test(location.search)) return false;          // volta do e-mail de confirmação: vai direto
    try { if (sessionStorage.getItem('ag_abertura') === '1') return false; } catch (e) { /* sem armazenamento */ }
    return true;
  }
  function abrir() {
    try { sessionStorage.setItem('ag_abertura', '1'); } catch (e) { /* */ }
    const el = document.createElement('div');
    el.className = 'ag-abertura'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Abertura Alien Gang Games');
    el.innerHTML = `<img alt="Alien Gang Games" src="${LOGO}"><p class="ag-gesto" hidden>Toque para começar</p>${viu() ? '<button type="button" class="ag-pular">Pular ⏭</button>' : ''}`;
    document.body.append(el); document.documentElement.classList.add('ag-travado');
    const img = el.querySelector('img'), gesto = el.querySelector('.ag-gesto');
    const au = new Audio(); au.preload = 'auto'; au.src = AUDIO; au.volume = 0.9;
    let dur = null, reserva = null, fim = false, raf = 0;
    au.addEventListener('loadedmetadata', () => { if (isFinite(au.duration) && au.duration > 0) dur = au.duration; });
    au.addEventListener('ended', () => termina(true));
    au.addEventListener('error', () => semSom());
    const tempo = () => (reserva != null ? performance.now() / 1000 - reserva : au.currentTime || 0);
    function semSom() { if (fim || reserva != null) return; dur = dur || RESERVA; reserva = performance.now() / 1000; gesto.hidden = true; }
    function quadro() {
      if (fim) return;
      const d = dur, t = tempo();
      let a = 0;
      if (d) { const fi = Math.min(FADE_IN, d / 3), fo = Math.min(FADE_OUT, d / 3); a = t <= 0 ? 0 : t < fi ? t / fi : t > d - fo ? Math.max(0, (d - t) / fo) : 1; }
      img.style.opacity = a; img.style.transform = `scale(${0.96 + 0.04 * Math.min(1, d ? t / d : 0)})`;
      if (reserva != null && t >= d) { termina(true); return; }
      raf = requestAnimationFrame(quadro);
    }
    function tenta() {
      gesto.hidden = true;
      let p; try { p = au.play(); } catch (e) { p = null; }
      if (p && p.catch) p.catch(() => { if (!fim && reserva == null) gesto.hidden = false; });
    }
    function termina(inteira) {
      if (fim) return; fim = true; cancelAnimationFrame(raf);
      if (inteira) { try { localStorage.setItem('ag_abertura_vista', '1'); } catch (e) { /* */ } }
      try { au.pause(); } catch (e) { /* */ } au.removeAttribute('src');
      el.classList.add('sai'); document.documentElement.classList.remove('ag-travado');
      setTimeout(() => el.remove(), 450);
      removeEventListener('keydown', tecla, true);
    }
    function tecla(e) {
      if (!gesto.hidden) { e.preventDefault(); tenta(); return; }
      if (e.key === 'Escape' && viu()) { e.preventDefault(); termina(false); }
    }
    el.addEventListener('pointerdown', (e) => { if (e.target.closest('.ag-pular')) { termina(false); return; } if (!gesto.hidden) tenta(); });
    addEventListener('keydown', tecla, true);
    tenta(); raf = requestAnimationFrame(quadro);
  }
  window.Abertura = { abrir };
  if (precisa()) { if (document.body) abrir(); else document.addEventListener('DOMContentLoaded', abrir); }
})();
