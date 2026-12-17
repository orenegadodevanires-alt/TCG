/* Trava de atualização (17/12/2026) — o mesmo arquivo vai no TCG (js/trava-versao.js) e em A Origem
   (origem/src/trava_versao.js).
   O servidor (tabela public.versoes_jogo, ver supabase/versoes_jogo.sql) diz, por plataforma, a versão mínima
   ("minima") e a mais nova ("atual"). O jogo compara com o próprio número de compilação:
     - abaixo da mínima: tela cheia "Atualize o jogo", que bloqueia tudo até atualizar;
     - abaixo da atual: só um aviso que dá para fechar.
   Sem internet ou com o servidor fora do ar o jogo NÃO trava (a aventura offline continua).
   Confere ao abrir, a cada 10 minutos e quando o jogador volta para o jogo.
   Só usa a chave PÚBLICA do projeto (leitura da tabela, liberada para todos). */
(function () {
  'use strict';
  const SUPA = 'https://wntwyslxbosokhrhblgt.supabase.co';
  const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndudHd5c2x4Ym9zb2tocmhibGd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxNjYzMjUsImV4cCI6MjExMTc0MjMyNX0.AZk-1YLKExZTGTJSoZ47lTTbv_UKyeYBoo38WJy-a9Q';
  const SITE = 'https://tcg.orenegadodevanires.workers.dev/';
  const UA = navigator.userAgent || '';

  function contexto() {
    const V = window.V;
    if (V && V.CONFIG && V.CONFIG.build != null) {                       // A Origem
      const plat = window.native ? 'origem_pc' : /VaniresAPK/.test(UA) ? 'origem_android' : 'origem_web';
      return { jogo: 'O Renegado de Vaníres: A Origem', plat, build: +V.CONFIG.build, nome: V.CONFIG.versao || '',
               padrao: SITE + '#/lobby' };
    }
    const A = window.TCG_APP;
    if (A) {                                                              // TCG
      if (A.noApp) {
        const m = /[?&]_apk=(\d+)/.exec(location.search);                 // a casca 1.0 não manda: vale 1
        return { jogo: 'Vaníres TCG', plat: 'tcg_android', build: m ? +m[1] : 1, nome: A.versao || '1.0',
                 padrao: SITE + 'assets/apk/VaniresTCG.apk' };
      }
      const b = A.build != null ? +A.build : 1;
      return { jogo: 'Vaníres TCG', plat: 'tcg_web', build: b, nome: String(b), padrao: '' };
    }
    return null;
  }

  const ehWeb = (c) => /_web$/.test(c.plat);

  function abrir(c, link) {
    if (ehWeb(c)) {                                                       // site: recarrega sem cache
      const u = location.pathname + '?_r=' + Date.now() + (location.hash || '');
      location.replace(u); return;
    }
    link = link || c.padrao;
    if (c.plat === 'origem_pc') {
      if (window.native && window.native.abrirLobby) window.native.abrirLobby(link); else window.open(link, '_blank');
      return;
    }
    if (c.plat === 'tcg_android') {                                       // o site está dentro da casca: abre fora dela
      try { window.top.location.href = link; return; } catch (e) { /* segue */ }
    }
    location.href = link;                                                 // no app, abre no navegador do celular
  }

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  // ---------- tela de bloqueio ----------
  let travado = false;
  function bloqueiaEntrada(e) {
    const caixa = document.getElementById('trava-versao');
    if (caixa && e.target && caixa.contains(e.target)) return;
    e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
  }
  function trava(c, l) {
    if (travado) return; travado = true;
    try { document.querySelectorAll('audio,video').forEach((a) => a.pause()); } catch (e) { /* ok */ }
    ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart',
     'touchend', 'touchmove', 'wheel', 'contextmenu', 'dblclick'].forEach((t) => window.addEventListener(t, bloqueiaEntrada, { capture: true, passive: false }));
    const web = ehWeb(c);
    const d = document.createElement('div');
    d.id = 'trava-versao';
    d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;' +
      'background:radial-gradient(circle at 50% 35%,rgba(60,40,10,.96),rgba(6,5,10,.985) 70%);font-family:system-ui,Segoe UI,Roboto,sans-serif;' +
      'color:#f3e6c4;padding:20px;box-sizing:border-box;text-align:center;touch-action:none';
    d.innerHTML =
      '<div style="max-width:420px;width:100%;border:2px solid #c9a24a;border-radius:16px;padding:26px 22px;background:rgba(18,14,10,.92);box-shadow:0 0 40px rgba(201,162,74,.35)">' +
        '<div style="font-size:44px;line-height:1">⬆️</div>' +
        '<h2 style="margin:12px 0 6px;font-size:22px;color:#ffd77a">Atualização obrigatória</h2>' +
        '<p style="margin:0 0 12px;font-size:15px;line-height:1.45">Saiu uma versão nova de <b>' + esc(c.jogo) + '</b>. ' +
          (web ? 'Recarregue para continuar jogando.' : 'Para continuar jogando, baixe e instale a atualização.') + '</p>' +
        (l.aviso ? '<p style="margin:0 0 12px;font-size:14px;color:#e9d39a">' + esc(l.aviso) + '</p>' : '') +
        '<p style="margin:0 0 18px;font-size:13px;opacity:.8">Sua versão: ' + esc(c.nome || c.build) + ' · Nova versão: ' + esc(l.nome_versao || l.atual || l.minima) +
          (web ? '' : '<br>Seu progresso continua guardado: instale por cima, sem desinstalar.') + '</p>' +
        '<button type="button" id="trava-versao-ok" style="font-size:17px;font-weight:700;padding:13px 26px;border-radius:12px;border:0;cursor:pointer;' +
          'background:linear-gradient(#ffd77a,#c9952f);color:#2a1a05;box-shadow:0 4px 14px rgba(0,0,0,.5)">' +
          (web ? '🔄 Atualizar agora' : '📥 Baixar atualização') + '</button>' +
      '</div>';
    (document.body || document.documentElement).appendChild(d);
    d.querySelector('#trava-versao-ok').addEventListener('click', () => abrir(c, l.link));
  }

  // ---------- aviso leve (versão nova, mas a sua ainda vale) ----------
  let avisou = false;
  function avisa(c, l) {
    if (avisou || travado) return; avisou = true;
    try { if (sessionStorage.getItem('aviso_versao_' + c.plat) === String(l.atual)) return; } catch (e) { /* ok */ }
    const d = document.createElement('div');
    d.id = 'aviso-versao';
    d.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483646;max-width:92vw;' +
      'background:rgba(18,14,10,.95);color:#f3e6c4;border:1px solid #c9a24a;border-radius:12px;padding:10px 12px;' +
      'font:14px system-ui,Segoe UI,Roboto,sans-serif;display:flex;gap:10px;align-items:center;box-shadow:0 4px 18px rgba(0,0,0,.5)';
    d.innerHTML = '<span>⬆️ Nova versão disponível (' + esc(l.nome_versao || l.atual) + ').</span>' +
      '<button type="button" data-a="ok" style="border:0;border-radius:8px;padding:6px 10px;background:#c9952f;color:#2a1a05;font-weight:700;cursor:pointer">' +
        (ehWeb(c) ? 'Atualizar' : 'Baixar') + '</button>' +
      '<button type="button" data-a="x" aria-label="Fechar" style="border:0;background:none;color:#f3e6c4;font-size:18px;cursor:pointer">✕</button>';
    d.addEventListener('click', (e) => {
      const a = e.target && e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'ok') abrir(c, l.link);
      if (a === 'x') { try { sessionStorage.setItem('aviso_versao_' + c.plat, String(l.atual)); } catch (er) { /* ok */ } d.remove(); }
    });
    (document.body || document.documentElement).appendChild(d);
  }

  // ---------- consulta ----------
  let ultima = 0;
  function confere() {
    if (travado) return;
    const c = contexto(); if (!c) return;
    if (Date.now() - ultima < 60000) return; ultima = Date.now();
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = setTimeout(() => ctl && ctl.abort(), 8000);
    fetch(SUPA + '/rest/v1/versoes_jogo?select=*&plataforma=eq.' + c.plat, {
      headers: { apikey: ANON, Authorization: 'Bearer ' + ANON }, cache: 'no-store', signal: ctl ? ctl.signal : undefined,
    }).then((r) => (r.ok ? r.json() : null)).then((lista) => {
      clearTimeout(t);
      const l = lista && lista[0]; if (!l) return;
      if (c.build < (+l.minima || 0)) trava(c, l);
      else if (c.build < (+l.atual || 0)) avisa(c, l);
    }).catch(() => { clearTimeout(t); /* sem internet: não trava */ });
  }

  window.TRAVA_VERSAO = { confere: () => { ultima = 0; confere(); }, contexto };
  const comeca = () => setTimeout(confere, 1200);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', comeca); else comeca();
  setInterval(confere, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') confere(); });
})();
