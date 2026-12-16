/* Holograma de combate + arena da mesa (remaster 16/12/2026).
   REGRA DE OURO: nada aqui decide o jogo. Tudo é lido do histórico (S.log) DEPOIS que o resultado já existe:
   no duelo contra a IA, depois do motor; no PvP, depois que o servidor confirmou a jogada e mandou a visão.
   A morte só aparece se o histórico disser "foi destruído"; o bloqueio só se disser "Ataque bloqueado".
   - Arena: sorteada pelo id da partida (mesmo resultado nos dois aparelhos). No X1 vale a arena do convite.
   - Holograma: painel no centro com os dois personagens (sprite animado da carta quando existe; senão o
     retrato da carta em projeção holográfica) e um selo com a miniatura da carta ao lado (identidade).
   - Desligável no painel ♪ ("Holograma de combate"); no gráfico Básico vira uma versão curta, sem partículas.
   Chamado por duelo.js depois de cada desenho da mesa: CombateHolo.depoisDoRender(mesa, J). */
(function () {
  'use strict';
  const DB = window.DB, U = window.U;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const E = () => window.Efeitos;
  const som = (ref, v) => { try { window.TCGSom && window.TCGSom.efeito(ref, v); } catch (e) { /* som nunca quebra a mesa */ } };
  const ligado = () => !(window.TCGSom && window.TCGSom.cfg && window.TCGSom.cfg.holoCombate === false);

  // ---------- estilos ----------
  const css = document.createElement('style');
  css.textContent = `
  .dl-mesa.dl-arena{background:linear-gradient(180deg,rgba(8,6,4,.78),rgba(8,6,4,.55) 45%,rgba(8,6,4,.82)),var(--arena) center/cover no-repeat;border-radius:12px}
  .dl-arena-nome{margin-left:8px;font-size:.75rem;color:#e8cf95;opacity:.85}
  .hc{position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);width:min(760px,94vw);height:min(300px,46vh);z-index:940;pointer-events:none;
    border-radius:14px;overflow:hidden;border:1px solid rgba(120,220,255,.55);box-shadow:0 0 30px rgba(80,200,255,.35),inset 0 0 40px rgba(80,200,255,.25);
    background:linear-gradient(180deg,rgba(4,10,18,.35),rgba(4,10,18,.75)),var(--arena) center/cover;opacity:0}
  .hc::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(140,230,255,.09) 0 1px,transparent 1px 4px);mix-blend-mode:screen}
  .hc::after{content:"";position:absolute;left:0;right:0;bottom:16%;height:1px;background:linear-gradient(90deg,transparent,rgba(140,230,255,.8),transparent);box-shadow:0 0 12px rgba(140,230,255,.8)}
  .hc-lut{position:absolute;bottom:16%;width:34%;height:76%;display:flex;align-items:flex-end;justify-content:center}
  .hc-lut.e{left:6%}.hc-lut.d{right:6%}
  .hc-fig{position:relative;height:100%;aspect-ratio:3/4;filter:drop-shadow(0 0 10px rgba(120,220,255,.75))}
  .hc-fig .spr{position:absolute;inset:0;background-repeat:no-repeat;background-position:0 50%;image-rendering:pixelated}
  .hc-fig .ret{position:absolute;inset:6% 4% 0;background-size:cover;background-position:center 25%;border-radius:50% 50% 8px 8px/40% 40% 8px 8px;
    -webkit-mask:linear-gradient(180deg,#000 70%,transparent);mask:linear-gradient(180deg,#000 70%,transparent);opacity:.92}
  .hc-fig .ret::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(120,220,255,.25),rgba(120,220,255,0) 60%);mix-blend-mode:screen}
  .hc-lut.d .hc-fig .spr{transform:scaleX(-1)}
  .hc-selo{position:absolute;bottom:-14%;display:flex;align-items:center;gap:6px;background:rgba(6,14,24,.85);border:1px solid rgba(120,220,255,.5);border-radius:8px;padding:3px 8px 3px 3px;
    font:600 12px/1.15 Cinzel,Georgia,serif;color:#dff6ff;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hc-lut.e .hc-selo{left:0}.hc-lut.d .hc-selo{right:0}
  .hc-selo img{width:28px;height:40px;object-fit:cover;border-radius:3px;border:1px solid var(--rar,#8fb)}
  .hc-pe{font:800 34px Cinzel,Georgia,serif;color:#ff6a4a;text-shadow:0 0 12px #000,0 0 6px #ff6a4a;position:absolute;top:18%;left:50%;transform:translateX(-50%)}
  .hc-escudo{position:absolute;inset:10% 8%;border-radius:50%;border:3px solid rgba(160,230,255,.9);box-shadow:0 0 24px rgba(160,230,255,.9),inset 0 0 24px rgba(160,230,255,.6)}
  .hc-rot{position:absolute;top:8px;left:0;right:0;text-align:center;font:700 13px Cinzel,Georgia,serif;color:#bfefff;letter-spacing:.08em;text-shadow:0 0 8px rgba(80,200,255,.9)}
  .hc-jog{position:absolute;inset:18% 20% 0;display:flex;align-items:center;justify-content:center;font:800 15px Cinzel,Georgia,serif;color:#dff6ff;
    border:2px solid rgba(120,220,255,.6);border-radius:50%;background:radial-gradient(circle,rgba(80,200,255,.25),rgba(80,200,255,0) 70%)}
  @media (max-width:600px){.hc{height:min(230px,40vh)}.hc-selo{font-size:10px}.hc-selo img{width:20px;height:28px}}`;
  document.head.append(css);

  // ---------- cartas: nome no histórico -> carta ----------
  const titulo = (c) => (c && c.subtitulo && /personagem/i.test(c.categoria || '') ? `${c.nome} — ${c.subtitulo}` : c && c.nome);
  function idsNaMesa(S) {
    const s = new Set();
    for (const L of S.j || []) {
      for (const u of L.campo || []) if (u && u.id) s.add(u.id);
      for (const c of L.cemiterio || []) if (c && c.id) s.add(c.id);
    }
    return s;
  }
  function acha(nome, S) {
    nome = (nome || '').trim(); if (!nome) return null;
    for (const id of idsNaMesa(S)) { const c = DB.carta[id]; if (c && (titulo(c) === nome || c.nome === nome)) return c; }
    return (DB.D.cartas || []).find((c) => titulo(c) === nome) || (DB.D.cartas || []).find((c) => c.nome === nome) || null;
  }
  const COR_RAR = { UL: '#ffd36b', UR: '#e8eef7', SR: '#c08cff', R: '#7cc0ff', U: '#ffd9f2', C: '#b9a27a' };

  function figuraHTML(c, nomeTxt) {
    const ar = (c && c.arte) || {};
    let fig;
    const hs = c && window.TCG_HOLO && window.TCG_HOLO[c.id];
    if (hs) {
      // quadro com a proporção certa, pés no chão, centralizado (dragão é largo: ocupa a largura)
      const larg = hs.fw / hs.fh > 1.1;
      fig = `<div class="spr" data-n="${hs.n}" data-fps="${hs.fps || 6}" style="${larg ? 'width:150%;left:-25%;right:auto;height:auto' : 'left:0;right:0;margin:0 auto;height:100%;width:auto'};top:auto;bottom:0;aspect-ratio:${hs.fw}/${hs.fh};background-image:url('${esc(hs.arquivo)}');background-size:${hs.n * 100}% 100%"></div>`;
    } else if (ar.anim && ar.anim.arquivo) fig = `<div class="spr" data-n="${ar.anim.n}" data-fps="${ar.anim.fps || 10}" style="background-image:url('${esc(ar.anim.arquivo)}');background-size:${ar.anim.n * 100}% 100%;${ar.anim.pixel === false ? 'image-rendering:auto;' : ''}"></div>`;
    else if (ar.cena || ar.full) fig = `<div class="ret" style="background-image:url('${esc(ar.cena || ar.full)}')"></div>`;
    else fig = `<div class="ret" style="background-image:url('assets/ui/emblema.webp');background-size:contain;background-repeat:no-repeat"></div>`;
    const selo = c ? `<div class="hc-selo" style="--rar:${COR_RAR[c.raridade] || '#8fb'}"><img src="${esc(ar.thumb || '')}" alt="">${esc(U.tituloCarta ? U.tituloCarta(c) : nomeTxt)}</div>`
      : `<div class="hc-selo">${esc(nomeTxt)}</div>`;
    return `<div class="hc-fig">${fig}</div>${selo}`;
  }

  // ---------- leitura do histórico ----------
  const chave = (l) => l ? l.t + '|' + l.tipo + '|' + l.txt : '';
  const vistos = new WeakMap();      // partida (objeto J) -> { n, k }
  function novas(J) {
    const L = J.S.log || [], v = vistos.get(J);
    vistos.set(J, { n: L.length, k: chave(L[L.length - 1]) });
    if (!v) return [];                                   // primeira vez: só registra (não reencena o passado)
    if (L.length >= v.n && v.n && chave(L[v.n - 1]) === v.k) return L.slice(v.n);
    for (let i = L.length - 1; i >= 0; i--) if (chave(L[i]) === v.k) return L.slice(i + 1);   // histórico cortado (PvP)
    return L.slice(-4);
  }
  // agrupa: cada ataque + o que o histórico diz que aconteceu com ele
  function cenas(linhas) {
    const out = [];
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i];
      if (l.tipo === 'invoca') { const m = /invoca (.+?)(?: \(P\d+\/R\d+\))?(?: sem custo!)?\.?$/.exec(l.txt); if (m) out.push({ tipo: 'invoca', nome: m[1] }); continue; }
      if (l.tipo !== 'ataque') continue;
      const m = /^(.+?) ataca (.+?)\.$/.exec(l.txt); if (!m) continue;
      const c = { tipo: 'ataque', at: m[1], alvo: m[2] === 'diretamente' ? null : m[2], res: 'nada' };
      for (let j = i + 1; j < linhas.length && linhas[j].tipo !== 'ataque' && linhas[j].tipo !== 'turno'; j++) {
        const x = linhas[j];
        if (x.txt === 'O ataque foi anulado.') { c.res = 'anulado'; break; }
        if (/^Ataque bloqueado/.test(x.txt)) { c.res = 'bloqueado'; break; }
        if (x.tipo === 'destruido' && c.alvo && x.txt.startsWith(c.alvo + ' foi destruído')) { c.res = 'destruido'; break; }
        const d = /sofre (\d+) de dano direto/.exec(x.txt); if (d && !c.alvo) { c.res = 'dano'; c.n = +d[1]; break; }
      }
      out.push(c);
    }
    return out;
  }

  // ---------- fila de cenas ----------
  const fila = []; let tocando = false;
  function enfileira(J, lista) {
    for (const c of lista) { if (fila.length >= 4) fila.shift(); fila.push({ J, c, vez: J.S.vez, eu: J.humano }); }
    if (!tocando) proxima();
  }
  async function proxima() {
    const it = fila.shift(); if (!it) { tocando = false; return; }
    tocando = true;
    try { if (it.c.tipo === 'ataque') await ataque(it); else invoca(it); } catch (e) { console.warn('holograma:', e); }
    proxima();
  }
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const anima = (el, k, o) => (el && el.animate ? el.animate(k, o).finished.catch(() => {}) : Promise.resolve());

  function invoca({ J, c }) {
    const S = J.S, carta = acha(c.nome, S), mesa = document.getElementById('mesa'); if (!mesa || !E()) return;
    const b = Array.from(mesa.querySelectorAll('.dl-un')).reverse().find((x) => (x.getAttribute('aria-label') || '').startsWith(c.nome));
    if (b) { E().brilhoRaridade(b, carta && carta.raridade || 'C'); if (carta && /UL|UR|U/.test(carta.raridade)) som('sfx/aura', .6); }
  }

  async function ataque({ J, c, vez, eu }) {
    if (!ligado()) return;
    const S = J.S, basico = !E() || E().nivel === 'basico';
    const meu = vez === eu;
    const cAt = acha(c.at, S), cDef = c.alvo ? acha(c.alvo, S) : null;
    const alvoNome = c.alvo || (S.j && S.j[1 - vez] ? S.j[1 - vez].nome : 'Oponente');
    const arena = arenaDe(J);
    const el = document.createElement('div');
    el.className = 'hc'; el.setAttribute('aria-hidden', 'true');
    el.style.setProperty('--arena', `url('${arena.img}')`);
    const ladoAt = meu ? 'e' : 'd', ladoDef = meu ? 'd' : 'e';
    el.innerHTML = `<div class="hc-rot">${esc(arena.nome)}</div>
      <div class="hc-lut ${ladoAt}" data-q="at">${figuraHTML(cAt, c.at)}</div>
      <div class="hc-lut ${ladoDef}" data-q="def">${c.alvo ? figuraHTML(cDef, c.alvo) : `<div class="hc-fig"><div class="hc-jog">${esc(alvoNome)}</div></div>`}</div>`;
    document.body.append(el);
    // anima os sprites da carta (mesmo esquema do card3d)
    const sprs = Array.from(el.querySelectorAll('.spr')); let vivo = true;
    (function quadro(t) { if (!vivo) return; for (const s of sprs) { const n = +s.dataset.n || 1; if (n > 1) s.style.backgroundPositionX = (Math.floor(t * (+s.dataset.fps || 10) / 1000) % n) / (n - 1) * 100 + '%'; } requestAnimationFrame(quadro); })(0);
    const at = el.querySelector('[data-q="at"] .hc-fig'), def = el.querySelector('[data-q="def"] .hc-fig');
    const dx = (meu ? 1 : -1) * Math.min(260, innerWidth * .28);
    const T = basico ? .55 : 1;
    await anima(el, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.96)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 220 * T, fill: 'forwards' });
    som(Math.random() < .5 ? 'sfx/swoosh_1' : 'sfx/swoosh_3', .7);
    await anima(at, [{ transform: 'translateX(0)' }, { transform: `translateX(${dx}px)` }], { duration: 320 * T, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' });
    // impacto: o que o histórico confirmou
    if (c.res === 'anulado' || c.res === 'bloqueado') {
      const esc2 = document.createElement('div'); esc2.className = 'hc-escudo'; def.append(esc2);
      som('sfx/metal_clang', .8);
      if (!basico) E().impacto(def, ['#bfefff', '#ffffff']);
      await anima(esc2, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1.05)' }, { opacity: 0, transform: 'scale(1.15)' }], { duration: 520 * T });
    } else {
      som(c.res === 'destruido' ? 'sfx/espada_final' : 'sfx/espada_impacto', .85);
      if (!basico) { E().impacto(def); E().tremer(el, c.res === 'destruido' ? 9 : 5); }
      if (c.res === 'dano') { const pe = document.createElement('div'); pe.className = 'hc-pe'; pe.textContent = '-' + c.n + ' PE'; def.append(pe); }
      await anima(def, [{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: `translateX(${dx * .08}px)`, filter: 'brightness(2.4) saturate(0)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], { duration: 260 * T });
      if (c.res === 'destruido') {
        if (!basico) E().destroi(def);
        await anima(def, [{ opacity: 1, transform: 'scale(1)', filter: 'none' }, { opacity: 0, transform: 'scale(.85) translateY(10%)', filter: 'brightness(2) hue-rotate(-30deg) blur(2px)' }], { duration: 480 * T, fill: 'forwards' });
      }
    }
    await anima(at, [{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], { duration: 300 * T, easing: 'ease-out', fill: 'forwards' });
    await espera(160 * T);
    await anima(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 * T, fill: 'forwards' });
    vivo = false; el.remove();
  }

  // ---------- arena ----------
  function arenaDe(J) {
    if (!J._arena) {
      const id = J.remoto ? J.remoto.idPartida : (J.S && J.S.seed != null ? 'ia-' + J.S.seed : 'ia-' + Math.random().toString(36).slice(2));
      J._arena = E() ? E().arena(id, J.remoto && J.remoto.arena) : { id: 'deserto', nome: 'Deserto de Vaníres', img: 'assets/arenas/o_deserto.webp' };
    }
    return J._arena;
  }
  function vesteArena(mesa, J) {
    const a = arenaDe(J);
    mesa.classList.add('dl-arena'); mesa.style.setProperty('--arena', `url('${a.img}')`);
    const f = mesa.querySelector('.dl-fases'); if (f && !f.querySelector('.dl-arena-nome')) f.insertAdjacentHTML('beforeend', `<span class="dl-arena-nome" title="Arena desta partida">⛰ ${esc(a.nome)}</span>`);
  }

  window.CombateHolo = {
    depoisDoRender(mesa, J) {
      if (!mesa || !J || !J.S) return;
      try {
        vesteArena(mesa, J);
        const l = novas(J); if (!l.length) return;
        const c = cenas(l); if (c.length) enfileira(J, c);
      } catch (e) { console.warn('holograma:', e); }
    },
    _cenas: cenas, _acha: acha, arenaDe,
  };
})();
