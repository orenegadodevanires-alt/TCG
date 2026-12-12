/* Abertura de Booster: palco em tela cheia com partículas, pacote 3D com brilho de foil,
   rasgo com o dedo (ou toque), luz da raridade saindo do pacote, revelação carta a carta
   com efeitos por raridade (Ultra Rara e Ultra Lendária com cerimônia própria), sons
   sintetizados (sem arquivos de áudio) e resumo final com as cartas novas. */
(function () {
  'use strict';
  const U = window.U, DB = window.DB;
  if (!U) return;
  const { esc } = U;
  const RAR_NOME = { C: 'Comum', R: 'Rara', SR: 'Super Rara', UR: 'Ultra Rara', UL: 'Ultra Lendária', U: 'Única' };
  const ORDEM = { C: 0, R: 1, SR: 2, UR: 3, UL: 4, U: 5 };
  const COR = { C: '#dfe9ff', R: '#7fb6ff', SR: '#c08cff', UR: '#ffcf5a', UL: '#ffd36b', U: '#f3dc9c' };
  const KEY_SOM = 'databook-tcg-som-v1';
  const reduz = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const carta = (id) => DB.carta[id] || { id, nome: id };
  const rarDe = (id) => carta(id).raridade || 'C';
  const nomeDe = (id) => U.tituloCarta(carta(id));
  const thumb = (id) => (carta(id).arte || {}).thumb || 'assets/ui/verso.webp';
  const espera = (ms) => new Promise((ok) => setTimeout(ok, reduz() ? Math.min(ms, 60) : ms));
  const lerSom = () => { try { return localStorage.getItem(KEY_SOM) !== '0'; } catch (e) { return true; } };
  const gravarSom = (v) => { try { localStorage.setItem(KEY_SOM, v ? '1' : '0'); } catch (e) { /* sem armazenamento */ } };

  // ------------------------------------------------------------------ sons sintetizados (Web Audio)
  const Som = {
    ctx: null, ligado: lerSom(),
    iniciar() { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) this.ctx = new C(); } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    tom(f, t, dur, tipo, vol, f2) {
      const c = this.ctx; if (!c || !this.ligado) return;
      const fx = window.TCGSom ? window.TCGSom.fx() : 1; if (!fx) return; vol = (vol || 0.15) * fx;   // canal de efeitos (js/som.js)
      const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + t;
      o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.05);
    },
    ruido(t, dur, f1, f2, vol, q) {
      const c = this.ctx; if (!c || !this.ligado) return;
      const fx = window.TCGSom ? window.TCGSom.fx() : 1; if (!fx) return; vol = (vol || 0.3) * fx;
      const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain(), t0 = c.currentTime + t;
      s.buffer = buf; bp.type = 'bandpass'; bp.Q.value = q || 1.2;
      bp.frequency.setValueAtTime(f1, t0); bp.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(vol || 0.3, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(bp).connect(g).connect(c.destination); s.start(t0);
    },
    rasgo() { this.ruido(0, 0.42, 900, 5200, 0.5, 0.9); this.ruido(0.05, 0.3, 2500, 9000, 0.25, 2); this.tom(180, 0, 0.25, 'sawtooth', 0.04, 90); },
    whoosh() { this.ruido(0, 0.35, 400, 2200, 0.18, 0.7); },
    virar() { this.ruido(0, 0.08, 3000, 6000, 0.22, 3); this.tom(520, 0, 0.08, 'triangle', 0.05); },
    brilho(base) { [1, 1.26, 1.5, 2, 2.52].forEach((k, i) => this.tom(base * k, i * 0.055, 0.35, 'sine', 0.07)); },
    tensao(dur) { this.tom(110, 0, dur, 'sawtooth', 0.035, 330); this.tom(55, 0, dur, 'sine', 0.08, 110); this.ruido(0, dur, 200, 3000, 0.06, 0.5); },
    ur() { this.brilho(660); [523, 659, 784].forEach((f) => this.tom(f, 0.12, 1.2, 'triangle', 0.06)); this.tom(1568, 0.2, 0.9, 'sine', 0.03); },
    ul() {
      [392, 523, 659, 784, 1047].forEach((f, i) => this.tom(f, i * 0.09, 0.5, 'square', 0.035));
      [523, 659, 784, 1047].forEach((f) => this.tom(f, 0.5, 2.2, 'triangle', 0.07));
      this.tom(65, 0.45, 1.8, 'sine', 0.18, 50);
      for (let i = 0; i < 10; i++) this.tom(2000 + Math.random() * 2500, 0.5 + i * 0.12, 0.25, 'sine', 0.025);
    },
  };

  // ------------------------------------------------------------------ partículas (canvas em tela cheia)
  function Particulas(canvas) {
    const ctx = canvas.getContext('2d');
    const ps = [];
    let vivo = true, ambiente = null, dpr = 1, W = 0, H = 0, ultimo = performance.now();
    const medir = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    medir(); window.addEventListener('resize', medir);
    const add = (p) => { if (ps.length < 900) ps.push(Object.assign({ vida: 0, max: 1.2, tam: 2, rot: 0, vr: 0, g: 0, arrasto: 0.985, tipo: 'faisca' }, p)); };
    function quadro(t) {
      if (!vivo) return;
      const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
      ctx.clearRect(0, 0, W, H);
      if (ambiente && !reduz()) {
        const n = W < 600 ? 0.6 : 1.4;
        if (Math.random() < n * dt * 30) add({ x: Math.random() * W, y: H + 10, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 60, max: 4 + Math.random() * 4, tam: 1 + Math.random() * 2.4, cor: ambiente[Math.floor(Math.random() * ambiente.length)], tipo: 'brasa', arrasto: 1 });
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.vida += dt;
        if (p.vida >= p.max) { ps.splice(i, 1); continue; }
        if (p.alvo) { p.vx += (p.alvo[0] - p.x) * 6 * dt; p.vy += (p.alvo[1] - p.y) * 6 * dt; }
        p.vx *= p.arrasto; p.vy = p.vy * p.arrasto + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const k = 1 - p.vida / p.max;
        if (p.tipo === 'confete') {
          ctx.globalCompositeOperation = 'source-over';
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.min(1, k * 2);
          ctx.fillStyle = p.cor; ctx.fillRect(-p.tam, -p.tam * 0.45, p.tam * 2, p.tam * 0.9 * Math.abs(Math.cos(p.rot * 2)) + 1); ctx.restore();
          ctx.globalCompositeOperation = 'lighter';
        } else if (p.tipo === 'anel') {
          ctx.globalAlpha = k * 0.8; ctx.strokeStyle = p.cor; ctx.lineWidth = 3 * k + 0.5;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.tam + (1 - k) * p.raio, 0, Math.PI * 2); ctx.stroke();
        } else {
          const brilho = p.tipo === 'brasa' ? Math.sin(Math.PI * (p.vida / p.max)) : k;
          ctx.globalAlpha = Math.max(0, brilho);
          const r = p.tam * (p.tipo === 'brasa' ? 1 : 0.6 + k * 0.8);
          const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
          gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, p.cor); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
    return {
      ambiente(cores) { ambiente = cores; },
      explosao(x, y, cores, n, forca, opts) {
        if (reduz()) n = Math.ceil(n / 4);
        for (let i = 0; i < n; i++) {
          const a = (opts && opts.arco) ? (opts.arco[0] + Math.random() * (opts.arco[1] - opts.arco[0])) : Math.random() * Math.PI * 2;
          const v = forca * (0.3 + Math.random() * 0.9);
          add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: 0.6 + Math.random() * 1.1, tam: 1.5 + Math.random() * 3, cor: cores[i % cores.length], g: (opts && opts.g) || 140, arrasto: 0.97 });
        }
      },
      confete(x, y, n) {
        if (reduz()) return;
        const cores = ['#ff7a1a', '#ffd36b', '#ff4fa3', '#7fb6ff', '#c08cff', '#7fe3a0', '#fff'];
        for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 350 + Math.random() * 650; add({ tipo: 'confete', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, arrasto: 0.985, max: 2.2 + Math.random() * 1.6, tam: 4 + Math.random() * 5, cor: cores[i % cores.length], vr: (Math.random() - 0.5) * 14 }); }
      },
      anel(x, y, cor, raio) { add({ tipo: 'anel', x, y, cor, tam: 20, raio: raio || 260, max: 0.8 }); },
      sugar(x, y, cores, n) {
        if (reduz()) return;
        for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, d = 220 + Math.random() * 260; add({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: 0, vy: 0, alvo: [x, y], arrasto: 0.9, max: 0.9 + Math.random() * 0.5, tam: 1.5 + Math.random() * 2, cor: cores[i % cores.length] }); }
      },
      parar() { vivo = false; window.removeEventListener('resize', medir); },
    };
  }

  // linha do rasgo (serrilhada) e recortes do pacote
  const LINHA_Y = 11.5;
  const serra = (() => { const pts = []; for (let i = 0; i <= 24; i++) pts.push([i / 24 * 100, LINHA_Y + (i % 2 ? 1.1 : -0.9) + Math.sin(i * 1.7) * 0.6]); return pts; })();
  const CLIP_TOPO = `polygon(0 0, 100% 0, ${serra.slice().reverse().map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
  const CLIP_CORPO = `polygon(${serra.map(([x, y]) => `${x}% ${y}%`).join(', ')}, 100% 100%, 0 100%)`;

  // ------------------------------------------------------------------ abertura
  // proximo (opcional): texto do único botão do resumo, para aberturas em sequência (Presente de Boas-vindas)
  function abrir({ produto, cartas, novas, jaAberto, onFechar, proximo }) {
    const gold = /gold/.test(produto.id || '');
    const imgPacote = `assets/boosters/${gold ? 'gold' : 'booster'}-pacote.webp`;
    const lista = [...cartas].sort((a, b) => ORDEM[rarDe(a)] - ORDEM[rarDe(b)]); // a melhor por último
    const melhor = rarDe(lista[lista.length - 1]);
    const novasSet = new Set(novas || []);
    const corAmb = gold ? ['#ffd36b', '#ffb02e', '#fff1c2'] : ['#bcd7ff', '#7fb6ff', '#e6eeff'];

    const el = document.createElement('div');
    el.className = 'bx' + (gold ? ' gold' : '');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Abrindo ' + (produto.nome || 'Booster'));
    el.innerHTML = `
      <canvas class="bx-fx" aria-hidden="true"></canvas>
      <div class="bx-raios" aria-hidden="true"></div>
      <div class="bx-flash" aria-hidden="true"></div>
      <div class="bx-topo">
        <span class="bx-titulo">${esc(produto.nome || 'Booster')}</span>
        <span class="bx-ctrl">
          <button type="button" class="bx-btn" data-a="som" aria-pressed="${Som.ligado}" aria-label="Som">${Som.ligado ? '🔊' : '🔇'}</button>
          <button type="button" class="bx-btn" data-a="pular">Pular ⏭</button>
          <button type="button" class="bx-btn bx-x" data-a="fechar" aria-label="Fechar">×</button>
        </span>
      </div>
      <div class="bx-palco">
        <div class="bx-pacote" tabindex="0" role="button" aria-label="Pacote fechado. Deslize sobre o topo para rasgar, ou toque para abrir.">
          <div class="bx-flutua">
            <div class="bx-luz" aria-hidden="true"></div>
            <div class="bx-pilha" aria-hidden="true">${lista.map(() => '<img src="assets/ui/verso.webp" alt="">').join('')}</div>
            <div class="bx-peca bx-corpo" style="clip-path:${CLIP_CORPO}"><img src="${imgPacote}" alt="" draggable="false"><i class="bx-foil" style="-webkit-mask-image:url('${imgPacote}');mask-image:url('${imgPacote}')"></i></div>
            <div class="bx-peca bx-tampa" style="clip-path:${CLIP_TOPO}"><img src="${imgPacote}" alt="" draggable="false"><i class="bx-foil" style="-webkit-mask-image:url('${imgPacote}');mask-image:url('${imgPacote}')"></i></div>
            <div class="bx-trilho" style="top:${LINHA_Y}%" aria-hidden="true"><i></i></div>
          </div>
        </div>
        <div class="bx-revela" hidden>
          <div class="bx-mesa"></div>
          <div class="bx-legenda" aria-live="polite"></div>
        </div>
        <div class="bx-resumo" hidden></div>
      </div>
      <div class="bx-rodape">
        <p class="bx-dica">Deslize o dedo sobre o topo do pacote para rasgar</p>
        <div class="bx-bandeja" hidden>${lista.map(() => '<span></span>').join('')}</div>
      </div>`;
    document.body.append(el);
    document.body.style.overflow = 'hidden';
    const $ = (s) => el.querySelector(s);
    const fx = Particulas($('.bx-fx'));
    fx.ambiente(corAmb);
    const centro = (n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
    const tremer = (forte) => { if (reduz()) return; el.classList.remove('treme', 'treme-forte'); void el.offsetWidth; el.classList.add(forte ? 'treme-forte' : 'treme'); };
    const flash = (cor, dur) => { const f = $('.bx-flash'); f.style.setProperty('--c', cor || '#fff'); f.style.setProperty('--d', (dur || 600) + 'ms'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };
    const raios = (r) => { const e = $('.bx-raios'); e.className = 'bx-raios' + (r ? ' on r-' + r : ''); };

    let fechado = false, fase = 'pacote';
    function fechar() {
      if (fechado) return; fechado = true;
      fx.parar(); window.Card3D && window.Card3D.limpar(el);
      el.remove(); document.body.style.overflow = '';
      document.removeEventListener('keydown', tecla, true);
      onFechar && onFechar();
    }
    function tecla(e) {
      if (e.key === 'Escape') { e.preventDefault(); fechar(); }
      else if ((e.key === 'Enter' || e.key === ' ') && fase === 'revelar' && !e.target.closest('button')) { e.preventDefault(); e.stopPropagation(); avancar(); }
    }
    document.addEventListener('keydown', tecla, true);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      if (b.dataset.a === 'fechar') fechar();
      else if (b.dataset.a === 'pular') resumo();
      else if (b.dataset.a === 'som') { Som.ligado = !Som.ligado; gravarSom(Som.ligado); b.textContent = Som.ligado ? '🔊' : '🔇'; b.setAttribute('aria-pressed', Som.ligado); if (Som.ligado) Som.iniciar(); }
    });
    setTimeout(() => { const p = $('.bx-pacote'); p && p.focus({ preventScroll: true }); }, 50);

    if (jaAberto) { resumo(); return { fechar }; }

    // ---------- fase 1: pacote flutuando, inclina com o ponteiro, rasga com o dedo
    const pac = $('.bx-pacote'), flut = $('.bx-flutua'), trilho = $('.bx-trilho i');
    let rasgando = null, progresso = 0, aberto = false;
    el.addEventListener('pointermove', (e) => {
      if (fase !== 'pacote' || aberto) return;
      const [cx, cy, r] = centro(pac);
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width))), ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height)));
      if (!reduz()) flut.style.setProperty('--rx', (-ny * 10).toFixed(2) + 'deg'), flut.style.setProperty('--ry', (nx * 14).toFixed(2) + 'deg');
      flut.style.setProperty('--gx', (50 + nx * 50).toFixed(1) + '%');
      if (rasgando) {
        const x = (e.clientX - r.left) / r.width;
        const ini = rasgando.x0;
        const p = rasgando.dir ? (rasgando.dir > 0 ? x - ini : ini - x) : Math.abs(x - ini);
        if (!rasgando.dir && Math.abs(x - ini) > 0.04) rasgando.dir = Math.sign(x - ini);
        progresso = Math.max(progresso, Math.min(1, p / 0.8));
        trilho.style.width = (progresso * 100) + '%';
        trilho.parentElement.classList.toggle('dir', rasgando.dir < 0);
        if (Math.random() < 0.5) fx.explosao(e.clientX, r.top + r.height * LINHA_Y / 100, corAmb, 2, 120, { g: 260 });
        if (progresso >= 1) rasgar(rasgando.dir || 1);
      }
    });
    pac.addEventListener('pointerdown', (e) => {
      if (aberto) return;
      Som.iniciar();
      const r = pac.getBoundingClientRect();
      rasgando = { x0: (e.clientX - r.left) / r.width, y0: e.clientY, t: performance.now(), dir: 0 };
      pac.setPointerCapture && pac.setPointerCapture(e.pointerId);
      pac.classList.add('segurando');
    });
    const soltar = (e) => {
      if (!rasgando || aberto) return;
      const toque = progresso < 0.08 && performance.now() - rasgando.t < 450;
      rasgando = null; pac.classList.remove('segurando');
      if (toque || progresso > 0.6) { rasgoAutomatico(); return; }
      progresso = 0; trilho.style.width = '0';
    };
    pac.addEventListener('pointerup', soltar);
    pac.addEventListener('pointercancel', soltar);
    pac.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !aberto) { e.preventDefault(); Som.iniciar(); rasgoAutomatico(); } });

    async function rasgoAutomatico() {
      if (aberto) return;
      const ini = progresso;
      for (let p = ini; p <= 1; p += 0.08) { progresso = p; trilho.style.width = (p * 100) + '%'; const [, , r] = centro(pac); fx.explosao(r.left + r.width * p, r.top + r.height * LINHA_Y / 100, corAmb, 2, 120, { g: 260 }); await espera(22); }
      rasgar(1);
    }

    async function rasgar(dir) {
      if (aberto) return; aberto = true; rasgando = null;
      $('.bx-dica').textContent = '';
      pac.classList.add('rasgado'); pac.style.setProperty('--dir', dir);
      Som.rasgo(); tremer(false);
      const [, , r] = centro(pac);
      const yL = r.top + r.height * LINHA_Y / 100;
      fx.explosao(r.left + r.width / 2, yL, [COR[melhor], '#fff', ...corAmb], 70, 420, { arco: [-Math.PI, 0], g: 380 });
      // luz saindo do pacote com a cor da melhor raridade (dica do que vem aí)
      pac.dataset.luz = melhor;
      await espera(650);
      Som.whoosh();
      pac.classList.add('saindo');
      await espera(reduz() ? 50 : 900);
      revelar();
    }

    // ---------- fase 2: revelação carta a carta
    let atual = -1, cardEl = null, virada = false, ocupado = false;
    const mesa = $('.bx-mesa'), legenda = $('.bx-legenda'), band = $('.bx-bandeja');
    function revelar() {
      fase = 'revelar';
      $('.bx-pacote').hidden = true; $('.bx-revela').hidden = false; band.hidden = false;
      $('.bx-dica').textContent = 'Toque na carta para virar';
      fx.ambiente(corAmb.slice(0, 2));
      proxima();
    }
    function proxima() {
      atual++;
      if (atual >= lista.length) { resumo(); return; }
      const id = lista[atual];
      virada = false; legenda.innerHTML = ''; raios(null);
      mesa.innerHTML = '';
      const restantes = lista.length - atual - 1;
      const pilha = document.createElement('div'); pilha.className = 'bx-resto'; pilha.innerHTML = Array.from({ length: Math.min(restantes, 4) }, (_, i) => `<img src="assets/ui/verso.webp" alt="" style="--i:${i + 1}">`).join('');
      mesa.append(pilha);
      const wrap = document.createElement('div'); wrap.className = 'bx-carta entrar';
      cardEl = window.Card3D ? window.Card3D.criar(carta(id)) : Object.assign(document.createElement('img'), { src: thumb(id) });
      if (cardEl._card) { const k = cardEl._card; k.st.base = 180; k.aplicar(); }
      cardEl.setAttribute('aria-label', `Carta ${atual + 1} de ${lista.length}, virada para baixo. Toque para virar.`);
      wrap.append(cardEl); mesa.append(wrap);
      wrap.dataset.rar = rarDe(id);
      let px = 0, py = 0;
      wrap.addEventListener('pointerdown', (e) => { px = e.clientX; py = e.clientY; if (!virada) e.stopPropagation(); }, true);
      // antes de virar, a carta não gira com o dedo (nada de espiar); o duplo clique do Card3D também fica desligado aqui
      wrap.addEventListener('pointermove', (e) => { if (!virada) e.stopPropagation(); }, true);
      wrap.addEventListener('dblclick', (e) => e.stopPropagation(), true);
      wrap.addEventListener('click', (e) => { if (Math.hypot(e.clientX - px, e.clientY - py) > 10) return; avancar(); });
      $('.bx-dica').textContent = `Carta ${atual + 1} de ${lista.length} · toque para virar`;
    }
    async function avancar() {
      if (ocupado || fase !== 'revelar') return;
      ocupado = true;
      try { if (!virada) await virar(); else await descartar(); } finally { ocupado = false; }
    }
    async function virar() {
      const id = lista[atual], r = rarDe(id), wrap = cardEl.parentElement;
      Som.iniciar();
      // suspense para as grandes
      if (r === 'UR' || r === 'UL') {
        wrap.classList.add('suspense', 'sus-' + r);
        const [cx, cy] = centro(wrap);
        Som.tensao(r === 'UL' ? 1.6 : 0.9);
        fx.sugar(cx, cy, r === 'UL' ? ['#ff7a1a', '#ffd36b', '#ff4fa3', '#7fb6ff'] : ['#ffd36b', '#fff1c2'], r === 'UL' ? 140 : 60);
        if (r === 'UL') { el.classList.add('escurece'); $('.bx-dica').textContent = '…'; }
        await espera(r === 'UL' ? 1600 : 900);
        wrap.classList.remove('suspense', 'sus-' + r);
      }
      virada = true;
      const inner = cardEl.querySelector('.c3-inner');
      if (inner) inner.style.transition = 'transform .75s cubic-bezier(.2,.9,.25,1.15)';
      if (cardEl._card) { cardEl._card.st.base = 360; cardEl._card.aplicar(); }
      Som.virar();
      await espera(330);
      const [cx, cy] = centro(wrap);
      wrap.classList.add('virada', 'v-' + r);
      if (r === 'C') fx.explosao(cx, cy, ['#fff', '#dfe9ff'], 18, 220);
      if (r === 'R') { fx.explosao(cx, cy, ['#7fb6ff', '#fff'], 34, 300); Som.brilho(880); }
      if (r === 'SR') { fx.explosao(cx, cy, ['#c08cff', '#fff', '#e3cbff'], 60, 380); fx.anel(cx, cy, '#c08cff', 220); Som.brilho(740); }
      if (r === 'UR') { flash('#fff3c4', 500); raios('UR'); tremer(false); fx.explosao(cx, cy, ['#ffd36b', '#fff', '#ffb02e'], 120, 520); fx.anel(cx, cy, '#ffd36b', 320); Som.ur(); }
      if (r === 'UL' || r === 'U') {
        el.classList.remove('escurece'); flash('#ffffff', 900); raios('UL'); tremer(true);
        fx.explosao(cx, cy, ['#ff7a1a', '#ffd36b', '#ff4fa3', '#7fb6ff', '#fff'], 220, 700); fx.anel(cx, cy, '#ffd36b', 420); setTimeout(() => fx.anel(cx, cy, '#ff4fa3', 520), 180);
        fx.confete(cx, cy + 40, 160); Som.ul();
      }
      if (inner) setTimeout(() => { inner.style.transition = ''; }, 800);
      const nova = novasSet.has(id);
      legenda.innerHTML = `${(r === 'UR' || r === 'UL' || r === 'U') ? `<div class="bx-faixa f-${esc(r)}">${r === 'UR' ? 'ULTRA RARA!' : r === 'U' ? 'ÚNICA!' : '✦ ULTRA LENDÁRIA ✦'}</div>` : ''}
        <span class="rar rar-${esc(r)}">${esc(r)}</span> <b>${esc(nomeDe(id))}</b> ${nova ? '<span class="bx-nova">NOVA!</span>' : ''}
        <small>${esc(RAR_NOME[r] || r)} · ${esc(carta(id).codigo || '')}</small>`;
      cardEl.setAttribute('aria-label', `${nomeDe(id)}, ${RAR_NOME[r] || r}${nova ? ', carta nova' : ''}. Toque para a próxima.`);
      const slot = band.children[atual];
      if (slot) { slot.className = 'ok rar-' + r; slot.style.backgroundImage = `url('${thumb(id)}')`; }
      $('.bx-dica').textContent = atual < lista.length - 1 ? 'Arraste para girar · toque para a próxima' : 'Toque para ver o resumo';
    }
    async function descartar() {
      const wrap = cardEl.parentElement;
      Som.whoosh();
      wrap.classList.add('sai');
      await espera(380);
      proxima();
    }

    // ---------- fase 3: resumo
    function resumo() {
      if (fase === 'resumo') return;
      fase = 'resumo'; raios(null); el.classList.remove('escurece');
      $('.bx-pacote').hidden = true; $('.bx-revela').hidden = true; band.hidden = true;
      $('[data-a="pular"]').hidden = true;
      const nNovas = lista.filter((id) => novasSet.has(id)).length;
      $('.bx-dica').textContent = '';
      const box = $('.bx-resumo'); box.hidden = false;
      box.innerHTML = `<h2>Seu ${esc(produto.nome || 'Booster')}</h2>
        <p class="bx-sub">${lista.length} cartas${nNovas ? ` · <b>${nNovas} nova${nNovas > 1 ? 's' : ''}</b> na coleção` : ''} · melhor: <span class="rar rar-${esc(melhor)}">${esc(RAR_NOME[melhor] || melhor)}</span></p>
        <div class="bx-grade">${lista.map((id, i) => `<a class="bx-mini rar-${esc(rarDe(id))}"${proximo ? '' : ` href="#/carta/${esc(id)}"`} style="--i:${i}" title="${esc(nomeDe(id))}">
          <img src="${esc(thumb(id))}" alt="${esc(nomeDe(id))}">${novasSet.has(id) ? '<span class="bx-nova">NOVA!</span>' : ''}
          <small><span class="rar rar-${esc(rarDe(id))}">${esc(rarDe(id))}</span> ${esc(nomeDe(id))}</small></a>`).join('')}</div>
        <p class="bx-acoes">${proximo
          ? `<button class="btn" type="button" data-a="fechar">${esc(proximo)}</button>`
          : `<a class="btn" href="#/minhas-cartas" data-sair>Ver minhas cartas</a> <a class="btn sec" href="#/loja?aba=boosters" data-sair>Abrir outro pacote</a> <button class="btn sec" type="button" data-a="fechar">Fechar</button>`}</p>`;
      box.querySelectorAll('[data-sair]').forEach((a) => a.addEventListener('click', () => { fechar(); }));
      if (!proximo) box.querySelectorAll('.bx-mini').forEach((a) => a.addEventListener('click', () => fechar()));
      const [cx, cy] = centro(box);
      if (!jaAberto) { fx.explosao(cx, cy - 60, [COR[melhor], '#fff'], 50, 380); if (melhor === 'UL') fx.confete(cx, cy, 90); }
      fx.ambiente(corAmb);
    }
    return { fechar };
  }

  window.BoosterFX = { abrir };
})();
