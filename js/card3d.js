/* Carta oficial viva: camadas (cena + sprite animado + efeito + moldura oficial + textos),
   rotação 3D com mouse/toque, verso oficial e brilho holográfico por raridade. */
(function () {
  'use strict';
  const { esc, CAT_NOME } = window.U;
  const D = window.DB.D;
  const CLA_NOME = Object.fromEntries(D.clas.map((c) => [c.id, c.nome]));
  const RAR_ESTRELAS = { C: 1, R: 2, SR: 3, UR: 4, UL: 5, U: 5 };
  const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vivos = new Set();

  function spriteHTML(a, cls) {
    if (!a) return '';
    const [x, y, w, h] = a.box;
    const filtro = a.filtro ? `filter:${a.filtro};` : '';
    return `<div class="c3-sprite ${cls}" data-n="${a.n}" data-fps="${a.fps}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%;` +
      `background-image:url('${a.arquivo}');background-size:${a.n * 100}% 100%;${filtro}${a.pixel ? '' : 'image-rendering:auto;'}"></div>`;
  }

  // nome em arco: acompanha a curva da faixa da moldura (16/12/2026, pedido do autor).
  // A faixa sobe no meio: no espaço do nome (620 x 99), o centro dela vai de y≈66 nas pontas a y≈39 no meio.
  let nArco = 0;
  function nomeArco(nome) {
    const id = 'c3arc' + (++nArco), txt = esc(String(nome || '').toLocaleUpperCase('pt-BR'));
    return `<svg class="c3-arco" viewBox="0 0 620 99" aria-hidden="true"><path id="${id}" d="M -10 68 Q 310 10 630 68" fill="none"/>` +
      `<text font-size="53"><textPath href="#${id}" startOffset="50%" text-anchor="middle" dominant-baseline="central">${txt}</textPath></text></svg>`;
  }
  function frenteHTML(c) {
    const ar = c.arte || {};
    const tipo = [CAT_NOME[c.categoria] || c.categoria, c.cla ? 'Clã ' + (CLA_NOME[c.cla] || c.cla) : ''].filter(Boolean).join(' · ');
    const est = RAR_ESTRELAS[c.raridade];
    const glow = ar.anim ? (() => {
      const [x, y, w, h] = ar.anim.box;
      return `<div class="c3-glow" style="left:${x + w * .2}%;top:${y + h * .3}%;width:${w * .6}%;height:${h * .7}%;background:${ar.aura || '#d9b45a'}"></div>`;
    })() : '';
    return `
      <div class="c3-win">
        <img class="c3-cena" src="${esc(ar.cena)}" alt="" draggable="false" loading="lazy">
        ${glow}${spriteHTML(ar.anim, 'anim')}${spriteHTML(ar.fx, 'fx')}
      </div>
      ${c.pendente ? '<div class="c3-pend">CARTA PENDENTE</div>' : ''}
      <img class="c3-frame" src="assets/molduras/${esc(ar.moldura || 'dourada')}.webp" alt="" draggable="false">
      <div class="c3-t c3-nome">${nomeArco(c.nome)}</div>
      <img class="c3-icone" src="assets/ui/icones/${esc(ar.icone || 'elmo')}.webp" alt="" draggable="false">
      <div class="c3-t c3-txt">
        <div class="c3-tipo">${esc(tipo)}</div>
        ${c.subtitulo ? `<div class="c3-sub">${esc(c.subtitulo)}</div>` : ''}
        <div class="c3-efeito">${esc(c.efeito || 'Efeito não documentado — pendente de definição oficial.')}</div>
      </div>
      <div class="c3-t c3-atk">${c.P == null ? '—' : c.P}</div>
      <div class="c3-t c3-def">${c.R == null ? '—' : c.R}</div>
      <div class="c3-t c3-frase">${c.frase ? '“' + esc(c.frase.replace(/^["“]|["”]$/g, '')) + '”' : ''}</div>
      ${est ? `<img class="c3-estrelas" src="assets/ui/estrelas/${est}.webp" alt="" draggable="false">` : '<div class="c3-t c3-raridade-pend">RARIDADE PENDENTE</div>'}
      ${c.cla ? `<img class="c3-emb" src="assets/ui/emblemas/${esc(c.cla)}.webp" alt="" draggable="false">` : ''}
      <div class="c3-t c3-codigo">${esc(c.codigo || 'S/ CÓDIGO')}</div>
      <div class="c3-t c3-rodape">O RENEGADO DE VANIRES · CONFRONTO DOS CLÃS</div>
      ${faiscas(c.raridade)}<div class="c3-holo"></div><div class="c3-glare"></div>`;
  }

  // faíscas que sobem (só UL, UR e U; o CSS só mostra no Alto/Ultra). Posições fixas por carta: sem sorteio a cada desenho.
  const COR_FA = { UL: '#ffd36b', UR: '#e8eef7', U: '#ffd9f2' };
  function faiscas(rar) {
    const cor = COR_FA[rar]; if (!cor) return '';
    let h = '';
    for (let i = 0; i < 9; i++) h += `<i style="left:${8 + i * 10.5}%;--d:${4 + (i * 7) % 5}s;--atr:${-(i * 1.3).toFixed(1)}s;--dx:${(i % 2 ? 1 : -1) * (1 + i % 3)}cqw"></i>`;
    return `<div class="c3-faisca" style="--fa:${cor}">${h}</div>`;
  }

  function criar(c, opts = {}) {
    const el = document.createElement('div');
    el.className = 'card3d';
    el.dataset.rar = c.raridade || '';
    el.tabIndex = 0;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `Carta ${c.codigo || ''} ${window.U.tituloCarta(c)}. Arraste para girar; duplo clique ou tecla F para virar.`);
    if (opts.largura) el.style.setProperty('--w', opts.largura);
    el.innerHTML = `<div class="c3-inner"><div class="c3-face c3-front">${frenteHTML(c)}</div>
      <div class="c3-face c3-back"><img src="${esc(D.ui.verso)}" alt="Verso oficial da carta" draggable="false"></div></div>`;
    const inner = el.querySelector('.c3-inner');
    const st = { base: 0, tx: 0, ty: 0, drag: false, sx: 0, sy: 0, sbase: 0, lastX: 0, lastT: 0, v: 0, auto: !!opts.autoGiro, t0: performance.now() };
    const aplicar = () => { inner.style.transform = `rotateX(${st.tx}deg) rotateY(${st.base + st.ty}deg)`; };
    const rel = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const brilho = (x, y) => {
      el.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      el.style.setProperty('--px', ((x - .5) * 2).toFixed(3)); el.style.setProperty('--py', ((y - .5) * 2).toFixed(3));
    };
    const snap = () => { st.base = Math.round(st.base / 180) * 180; el.classList.remove('livre'); aplicar(); };

    el.addEventListener('pointermove', (e) => {
      const [x, y] = rel(e);
      brilho(Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y)));
      st.auto = false;
      if (st.drag) {
        const dx = e.clientX - st.sx, dy = e.clientY - st.sy;
        const now = performance.now();
        st.v = (e.clientX - st.lastX) / Math.max(1, now - st.lastT);
        st.lastX = e.clientX; st.lastT = now;
        st.base = st.sbase + dx * 0.6;
        st.tx = Math.max(-35, Math.min(35, -dy * 0.25));
        st.ty = 0;
      } else if (!reduz) {
        st.ty = (x - .5) * 26; st.tx = (.5 - y) * 20;
      }
      aplicar();
    });
    el.addEventListener('pointerdown', (e) => {
      if (e.button && e.button !== 0) return;
      st.drag = true; st.sx = e.clientX; st.sy = e.clientY; st.sbase = st.base + st.ty; st.base = st.sbase; st.ty = 0;
      st.lastX = e.clientX; st.lastT = performance.now(); st.v = 0;
      el.classList.add('livre', 'arrastando', 'inclinada'); el.setPointerCapture(e.pointerId);
    });
    const soltar = () => {
      if (!st.drag) return;
      st.drag = false; el.classList.remove('arrastando'); setTimeout(() => el.classList.remove('inclinada'), 600);
      st.base += st.v * 140; st.tx = 0; snap();
    };
    el.addEventListener('pointerup', soltar);
    el.addEventListener('pointercancel', soltar);
    el.addEventListener('pointerleave', () => { if (!st.drag) { st.tx = 0; st.ty = 0; aplicar(); } });
    el.addEventListener('dblclick', () => { st.base += 180; snap(); });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { st.base -= 30; aplicar(); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { st.base += 30; aplicar(); e.preventDefault(); }
      else if (e.key === 'f' || e.key === 'F' || e.key === 'Enter' || e.key === ' ') { st.base = Math.round(st.base / 180) * 180 + 180; aplicar(); e.preventDefault(); }
    });
    el.addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') snap(); });
    el._card = { st, aplicar, snap, virar: () => { st.base = Math.round(st.base / 180) * 180 + 180; aplicar(); }, sprites: Array.from(el.querySelectorAll('.c3-sprite')) };
    vivos.add(el);
    requestAnimationFrame(() => ajustarTexto(el));
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => ajustarTexto(el)); ro.observe(el); el._ro = ro; }
    return el;
  }

  function ajustarTexto(el) {
    const box = el.querySelector('.c3-txt'), ef = el.querySelector('.c3-efeito');
    if (!box || !ef || !box.clientHeight) return;
    let s = 2.9;
    ef.style.fontSize = s + 'cqw';
    while (box.scrollHeight > box.clientHeight + 1 && s > 1.3) { s -= 0.1; ef.style.fontSize = s.toFixed(2) + 'cqw'; }
    const nome = el.querySelector('.c3-nome'), sp = nome && nome.firstElementChild;
    if (sp && sp.tagName.toLowerCase() === 'svg') {
      // cabe na faixa: a fonte diminui até o nome caber no arco (máx. 53 = 5.3% da largura da carta)
      const tx = sp.querySelector('text'); let n = 53; tx.setAttribute('font-size', n);
      try { while (tx.getComputedTextLength() > 560 && n > 24) { n -= 1.5; tx.setAttribute('font-size', n); } } catch (e) { /* fora da tela */ }
    } else if (sp) { let n = 5.3; sp.style.fontSize = ''; nome.style.fontSize = n + 'cqw'; while (sp.scrollWidth > nome.clientWidth && n > 2.4) { n -= 0.15; nome.style.fontSize = n.toFixed(2) + 'cqw'; } }
    const fr = el.querySelector('.c3-frase');
    if (fr) { let f = 2.45; fr.style.fontSize = f + 'cqw'; while (fr.scrollHeight > fr.clientHeight + 1 && f > 1.3) { f -= 0.1; fr.style.fontSize = f.toFixed(2) + 'cqw'; } }
  }

  // laço único de animação (sprites + giro automático do herói)
  function tick(t) {
    for (const el of vivos) {
      if (!el.isConnected) { vivos.delete(el); el._ro && el._ro.disconnect(); continue; }
      const k = el._card;
      for (const s of k.sprites) {
        const n = +s.dataset.n, fps = +s.dataset.fps || 10;
        if (n > 1) { const i = Math.floor(t * fps / 1000) % n; if (s._i !== i) { s._i = i; s.style.backgroundPositionX = (i / (n - 1) * 100) + '%'; } }
      }
      if (k.st.auto && !reduz) {
        k.st.ty = Math.sin((t - k.st.t0) / 1400) * 14; k.st.tx = Math.cos((t - k.st.t0) / 1900) * 5; k.aplicar();
        // o reflexo holográfico acompanha o giro automático
        el.style.setProperty('--gx', (50 + k.st.ty * 2.6).toFixed(1) + '%'); el.style.setProperty('--gy', (40 - k.st.tx * 4).toFixed(1) + '%');
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function limpar(container) {
    for (const el of vivos) { if (!container || container.contains(el)) { el._ro && el._ro.disconnect(); vivos.delete(el); } }
  }

  // controles opcionais abaixo da carta
  function controles(el) {
    const div = document.createElement('div');
    div.innerHTML = `<div class="c3-ctrl">
      <button class="btn sec" data-a="esq" aria-label="Girar para a esquerda">⟲ Girar</button>
      <button class="btn sec" data-a="virar">Virar carta</button>
      <button class="btn sec" data-a="dir" aria-label="Girar para a direita">Girar ⟳</button>
      <button class="btn sec" data-a="anim" aria-pressed="false">Pausar animação</button></div>
      <p class="c3-dicas">Mova o mouse para inclinar · arraste para girar 360° · duplo clique para ver o verso</p>`;
    div.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const k = el._card;
      if (b.dataset.a === 'virar') k.virar();
      else if (b.dataset.a === 'esq' || b.dataset.a === 'dir') {
        const alvo = k.st.base + (b.dataset.a === 'dir' ? 360 : -360);
        el.classList.remove('livre'); el.querySelector('.c3-inner').style.transition = 'transform 1.4s cubic-bezier(.3,.7,.2,1)';
        k.st.base = alvo; k.aplicar(); setTimeout(() => { el.querySelector('.c3-inner').style.transition = ''; }, 1450);
      } else if (b.dataset.a === 'anim') {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', on); b.textContent = on ? 'Retomar animação' : 'Pausar animação';
        k.sprites.forEach((s) => { s.dataset.nPause = s.dataset.nPause || s.dataset.n; s.dataset.n = on ? 1 : s.dataset.nPause; });
      }
    });
    return div;
  }

  window.Card3D = { criar, limpar, controles, ajustarTexto };
})();
