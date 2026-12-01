/* Inicialização: menu, busca global, modo incorporado (Blogger) e roteador. */
(function () {
  'use strict';
  const { $, navegar } = window.U;
  if (!window.DB) return;
  const params = new URLSearchParams(location.search);
  if (params.has('embed')) document.body.classList.add('embed');

  const btn = $('#menuBtn'), nav = $('#nav');
  btn.addEventListener('click', () => { const a = nav.classList.toggle('aberto'); btn.setAttribute('aria-expanded', a); });
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.remove('aberto'); btn.setAttribute('aria-expanded', 'false'); } });

  $('#buscaTopo').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('#buscaInput').value.trim();
    if (q) location.hash = '#/busca?q=' + encodeURIComponent(q);
  });
  $('#geradoEm').textContent = `Banco de dados gerado em ${window.DB.D.meta.gerado_em} · ${window.DB.D.meta.totais.cartas} cartas.`;

  window.addEventListener('hashchange', navegar);
  navegar();
})();
