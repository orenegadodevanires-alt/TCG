/* Som e música do TCG (11/12/2026).
   A biblioteca é a mesma de O Renegado de Vaníres: A Origem — os arquivos ficam em origem/assets/audio/ do próprio
   site (nada é copiado, nada vem de outro servidor, funciona sem login). Todas as faixas usadas aqui são do Pixabay,
   sob a Pixabay Content License (lista completa em origem/data/sons_trilha.js → V.SONS_LICENCAS).
   - Música por tela: início/lobby, coleção, preparação (decks, loja, passe), lore (personagens, clãs, manual),
     duelo, PvP e Guerra do Renegado; troca com crossfade e continua de onde parou ao voltar.
   - Vinhetas: fanfarra na vitória, eco na derrota (o resultado continua escrito na tela: o som nunca é necessário).
   - Configurações (botão ♪ no canto): volume geral, música liga/desliga + volume, efeitos liga/desliga + volume.
     Ficam salvas neste aparelho. Os sons do booster (js/booster-abrir.js) seguem o canal de efeitos.
   - Nunca toca antes de um toque/tecla (regra dos navegadores), nem por cima da abertura, nem no modo incorporado
     (Blogger) a menos que o jogador ligue. Fora da aba, a música para. */
(function () {
  'use strict';
  const BASE = 'origem/assets/audio/';
  const KEY = 'tcg_som';
  const embed = /[?&]embed/.test(location.search);
  const PAD = { geral: 0.8, musica: 0.5, efeitos: 0.8, musicaOn: !embed, efeitosOn: true, holoCombate: true };
  const cfg = Object.assign({}, PAD);
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* sem armazenamento */ }
  const guarda = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) { /* */ } };

  // faixas (pontos de laço medidos no preparo: o fim emenda no começo sem corte)
  const F = {
    tcg_tema: [3.0251, 77.2539], tcg_fantasia: [3.0251, 93.9647], tcg_colecao: [3.0251, 112.0177], tcg_duelo: [3.0251, 109.0989],
    mapa_historias: [3.0251, 129.0043], chefe_dark_epic: [3.0251, 148.0438], combate_action_battle: [3.0251, 83.7661],
  };
  // temas de clã e de personagem (data/sons_temas.js): 'c_fozag', 'p_zero-fozag'… arquivos em assets/audio/temas/
  const TEMAS = () => window.TCG_TEMAS || {};
  const tem = (n) => (TEMAS()[n] ? n : null);
  function temaDaCarta(id) {
    const D = window.DB && window.DB.D; if (!D) return null;
    const p = (D.personagens || []).find((x) => (x.cartas || []).includes(id));
    if (p) return tem('p_' + p.id) || tem('c_' + p.cla);
    const c = (D.cartas || []).find((x) => x.id === id);
    return c && c.cla ? tem('c_' + String(c.cla).toLowerCase()) : null;
  }
  // tela -> música
  function musicaDaRota(path) {
    let m;
    if ((m = /^\/personagem\/(.+)$/.exec(path))) { const id = decodeURIComponent(m[1]); const p = window.DB && (window.DB.D.personagens || []).find((x) => x.id === id); return tem('p_' + id) || (p && tem('c_' + p.cla)) || 'mapa_historias'; }
    if ((m = /^\/cla\/(.+)$/.exec(path))) return tem('c_' + decodeURIComponent(m[1])) || 'mapa_historias';
    if ((m = /^\/carta\/(.+)$/.exec(path))) return temaDaCarta(decodeURIComponent(m[1])) || 'tcg_colecao';
    if (/^\/(duelo\/jogo|duelo\/tutorial\/)/.test(path)) return 'tcg_duelo';
    if (/^\/pvp\/partida\//.test(path)) return 'combate_action_battle';
    if (/^\/guerra\/jogo/.test(path)) return 'chefe_dark_epic';
    if (/^\/(galeria|carta\/|colecoes|colecionador|minhas-cartas|itens|campos|auras?(\/|$))/.test(path)) return 'tcg_colecao';
    if (/^\/(personagens?|clas?|manual|guerra\/regras|hall-da-fama|sobre)(\/|$)/.test(path)) return 'mapa_historias';
    if (/^\/(duelo|decks?|pvp|guerra|loja|passe)(\/|$)/.test(path)) return 'tcg_fantasia';
    if (/^\/(conta|admin|termos|privacidade|busca)(\/|$)/.test(path)) return null;     // sem troca: fica o que estava
    return 'tcg_tema';
  }

  // ---------- música (dois players, crossfade) ----------
  const pos = {};                 // onde cada faixa parou
  let atual = null, saindo = [], liberado = false, querida = null, oculto = document.hidden, vinheta = 1;
  const volMusica = () => (cfg.musicaOn && !oculto ? cfg.geral * cfg.musica * 0.7 * vinheta : 0);
  function cria(nome) {
    const T = TEMAS()[nome];
    const a = new Audio(T ? 'assets/audio/temas/' + nome + '.mp3' : BASE + 'musica/' + nome + '.mp3'); a.preload = 'auto'; a.volume = 0;
    const p = pos[nome]; if (p && Date.now() - p.q < 300000) a.addEventListener('loadedmetadata', () => { try { a.currentTime = p.t; } catch (e) { /* */ } }, { once: true });
    return { nome, a, v: 0, alvo: 1 };
  }
  function toca(nome) {
    querida = nome;
    if (!liberado || !nome) return;
    if (atual && atual.nome === nome) { atual.alvo = 1; return; }
    if (atual) { atual.alvo = 0; try { pos[atual.nome] = { t: atual.a.currentTime, q: Date.now() }; } catch (e) { /* */ } saindo.push(atual); }
    atual = cria(nome);
    if (volMusica() > 0) { const p = atual.a.play(); if (p && p.catch) p.catch(() => {}); }
  }
  setInterval(() => {
    const vm = volMusica();
    for (const f of [atual].concat(saindo)) {
      if (!f) continue;
      f.v += ((f === atual ? f.alvo : 0) - f.v) * 0.12;
      try {
        f.a.volume = Math.max(0, Math.min(1, f.v * vm));
        const L = F[f.nome] || TEMAS()[f.nome]; if (L && f.a.currentTime >= L[1] - 0.08) f.a.currentTime = L[0];
        if (f === atual && vm > 0 && f.a.paused) { const p = f.a.play(); if (p && p.catch) p.catch(() => {}); }
        if (f === atual && vm === 0 && !f.a.paused && f.v * 0.7 < 0.01) f.a.pause();
      } catch (e) { /* */ }
    }
    saindo = saindo.filter((f) => { if (f.v > 0.01) return true; try { f.a.pause(); f.a.removeAttribute('src'); f.a.load(); } catch (e) { /* */ } return false; });
  }, 50);
  function rotaAtual() { const h = location.hash.replace(/^#/, '') || '/'; return h.split('?')[0]; }
  function segueRota() { const m = musicaDaRota(rotaAtual()); if (m) toca(m); else if (!atual && !querida) toca('tcg_tema'); }
  function libera() {
    if (liberado) return;
    if (document.querySelector('.ag-abertura')) {              // a abertura tem o próprio áudio: a trilha entra quando ela sai
      if (!libera.espera) libera.espera = setInterval(() => { if (!document.querySelector('.ag-abertura')) { clearInterval(libera.espera); libera.espera = 0; libera(); } }, 300);
      return;
    }
    liberado = true; segueRota();
  }
  addEventListener('pointerdown', libera, true); addEventListener('keydown', libera, true);
  addEventListener('hashchange', segueRota);
  document.addEventListener('visibilitychange', () => { oculto = document.hidden; });

  // ---------- efeitos e vinhetas ----------
  const volEfeitos = () => (cfg.efeitosOn ? cfg.geral * cfg.efeitos : 0);
  function efeito(ref, v) {
    const k = volEfeitos(); if (!k || !liberado) return;
    const a = new Audio(BASE + ref + '.mp3'); a.volume = Math.min(1, k * (v || 1));
    const p = a.play(); if (p && p.catch) p.catch(() => {});
  }
  function abaixaMusica(seg) { vinheta = 0.25; clearTimeout(abaixaMusica.t); abaixaMusica.t = setTimeout(() => { vinheta = 1; }, seg * 1000); }
  // resultado de partida: duelo, treino, PvP e Guerra escrevem um título "Vitória"/"Derrota" na tela
  let ultimo = 0;
  function olhaResultado(no) {
    if (!no || no.nodeType !== 1) return;
    const hs = no.matches && no.matches('h2') ? [no] : no.querySelectorAll ? no.querySelectorAll('h2') : [];
    for (const h of hs) {
      const t = (h.textContent || '').trim();
      const vit = /^(🏆\s*)?Vitória|^Você venceu/.test(t), der = /^Derrota/.test(t);
      if ((vit || der) && Date.now() - ultimo > 3000) { ultimo = Date.now(); abaixaMusica(vit ? 3 : 5); efeito(vit ? 'ui/vitoria_fanfarra' : 'ui/derrota_gameover', 0.9); return; }
    }
  }
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) olhaResultado(n); })
    .observe(document.body, { childList: true, subtree: true });

  // ---------- painel de configurações ----------
  const css = document.createElement('style');
  css.textContent = `
  .som-btn{position:fixed;left:14px;bottom:14px;z-index:900;width:42px;height:42px;border-radius:50%;border:1px solid #7a5a2a;background:#1a130c;color:#e8cf95;font-size:20px;cursor:pointer;box-shadow:0 2px 10px #000a}
  .som-btn:focus-visible{outline:2px solid #e8cf95;outline-offset:2px}
  .som-painel{position:fixed;left:14px;bottom:64px;z-index:901;width:min(300px,calc(100vw - 28px));background:#140f0a;border:1px solid #7a5a2a;border-radius:10px;padding:14px 16px;color:#e8dcc0;font:15px 'EB Garamond',Georgia,serif;box-shadow:0 6px 24px #000c}
  .som-painel h3{margin:0 0 10px;font:700 15px Cinzel,Georgia,serif;color:#e8cf95;letter-spacing:.04em}
  .som-painel label{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:8px 0}
  .som-painel input[type=range]{flex:1;accent-color:#c9a04a}
  .som-painel .som-nota{font-size:12px;color:#a89878;margin:10px 0 0}
  body.embed .som-btn{bottom:8px;left:8px}`;
  document.head.append(css);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'som-btn'; btn.setAttribute('aria-haspopup', 'dialog');
  const icone = () => { const mudo = !(cfg.musicaOn || cfg.efeitosOn) || cfg.geral === 0; btn.textContent = mudo ? '🔇' : '♪'; btn.setAttribute('aria-label', 'Som e música' + (mudo ? ' (desligado)' : '')); btn.title = btn.getAttribute('aria-label'); };
  let painel = null;
  function abre() {
    if (painel) { fecha(); return; }
    libera();
    painel = document.createElement('div');
    painel.className = 'som-painel'; painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-label', 'Som e música');
    const faixa = (k, rot) => `<label>${rot}<input type="range" min="0" max="100" step="5" value="${Math.round(cfg[k] * 100)}" data-k="${k}" aria-label="${rot}"></label>`;
    const chave = (k, rot) => `<label>${rot}<input type="checkbox" data-k="${k}" ${cfg[k] ? 'checked' : ''}></label>`;
    painel.innerHTML = `<h3>Som e música</h3>${faixa('geral', 'Volume geral')}${chave('musicaOn', 'Música')}${faixa('musica', 'Volume da música')}${chave('efeitosOn', 'Efeitos')}${faixa('efeitos', 'Volume dos efeitos')}
      ${window.Efeitos ? `<h3 style="margin-top:14px">Gráficos</h3><label>Qualidade<select data-fx="1" aria-label="Qualidade gráfica" style="background:#1a130c;color:#e8dcc0;border:1px solid #7a5a2a;border-radius:6px;padding:3px 6px">${window.Efeitos.NIVEIS.map((n) => `<option value="${n}" ${n === window.Efeitos.nivel ? 'selected' : ''}>${window.Efeitos.NOME[n]}</option>`).join('')}</select></label>${chave('holoCombate', 'Cena de batalha animada')}` : ''}
      <p class="som-nota">Fica salvo neste aparelho. Trilha: Pixabay (Pixabay Content License), a mesma de A Origem.${window.Efeitos && window.Efeitos.reduz ? ' Seu aparelho pede menos movimento: os gráficos ficam no Básico.' : ''}</p>`;
    painel.addEventListener('change', (e) => { if (e.target.dataset.fx) window.Efeitos.define(e.target.value); });
    painel.addEventListener('input', (e) => {
      const k = e.target.dataset.k; if (!k) return;
      cfg[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value / 100;
      guarda(); icone();
      if (k === 'musicaOn' && cfg.musicaOn) segueRota();
    });
    painel.addEventListener('change', (e) => { if (e.target.dataset.k === 'efeitos' || e.target.dataset.k === 'efeitosOn') efeito('ui/vitoria_fanfarra', 0.5); });
    document.body.append(painel);
    painel.querySelector('input').focus();
  }
  function fecha() { if (painel) { painel.remove(); painel = null; btn.focus(); } }
  btn.addEventListener('click', abre);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && painel) fecha(); });
  document.addEventListener('pointerdown', (e) => { if (painel && !painel.contains(e.target) && e.target !== btn) fecha(); });
  icone();
  const pronto = () => document.body.append(btn);
  if (document.body) pronto(); else document.addEventListener('DOMContentLoaded', pronto);

  window.TCGSom = { fx: volEfeitos, efeito, toca, cfg, musicaDaRota, estado: () => ({ liberado, tocando: atual && atual.nome, vol: atual && atual.a.volume }) };
})();
