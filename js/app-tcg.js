/* App Android do TCG (assets/apk/VaniresTCG.apk).
   O app é uma casca que abre este mesmo site dentro dele (mesmo servidor, mesma conta). O user-agent
   dele termina em " VaniresTCG" (o APK de A Origem usa " VaniresAPK").
   - TCG_APP.link: endereço do APK, usado nos botões "Baixar o app" (escondidos dentro do próprio app).
   - Botão "voltar" do celular: a casca manda {tcgApk:'voltar'}; aqui ele fecha a janela aberta ou volta uma tela. */
(function () {
  'use strict';
  const NO_APP = /VaniresTCG/.test(navigator.userAgent) && window.parent !== window;
  const APP = (window.TCG_APP = { noApp: NO_APP, link: 'assets/apk/VaniresTCG.apk', versao: '1.0', build: 1 });   // build: versão do site (a trava de atualização compara com o servidor)
  const ANDROID = /Android/i.test(navigator.userAgent);

  // botão pronto para as páginas: <a> de download (some dentro do app)
  APP.botao = (classe) => (NO_APP ? '' : `<a class="${classe || 'btn sec'} baixar-app-tcg" href="${APP.link}" download="VaniresTCG.apk" rel="noopener" title="App Android do TCG · versão ${APP.versao} · instala ao lado do Origin Survival">📱 Baixar o app Android do TCG</a>`);
  APP.dica = () => (NO_APP ? '' : `<p class="mini baixar-app-dica">${ANDROID ? 'No celular, abra o arquivo baixado e permita instalar apps desta fonte, se o Android pedir.' : 'Baixe pelo celular Android (ou copie o arquivo .apk para ele).'} Joga online, com a mesma conta do site.</p>`);

  if (!NO_APP) return;
  document.documentElement.classList.add('no-app');

  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data || e.data.tcgApk !== 'voltar') return;
    const modal = document.getElementById('modal');
    const tinhaModal = modal && !modal.hidden;
    const ev = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.dispatchEvent(ev);                 // fecha carta ampliada, booster, passe, som…
    if (tinhaModal || ev.defaultPrevented) return;
    const h = location.hash || '#/';
    if (h === '#/' || h === '#') return;        // na tela inicial o voltar não faz nada
    // no meio da partida: "Abandonar a partida?" (trava de partida); o confirm() não aparece dentro do app
    const T = window.TRAVA_PARTIDA;
    if (T && T.ativa) { T.pedirSaida(() => history.back()); return; }
    history.back();
  });
})();
