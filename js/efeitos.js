/* Sistema central de efeitos visuais do TCG (remaster 16/12/2026).
   - Nível de qualidade: basico | medio | alto | ultra (os mesmos nomes de A Origem). Detecção automática na
     primeira visita, salvo neste aparelho, e "prefers-reduced-motion" sempre vence (vira básico).
   - <html data-fx="..."> deixa o CSS ligar/desligar partículas e animações por nível.
   - Partículas, impacto e faíscas num único laço de animação (canvas por camada), com teto por nível.
   Nada aqui decide resultado de jogo: é só aparência. */
(function () {
  'use strict';
  const KEY = 'tcg_fx_nivel';
  const NIVEIS = ['basico', 'medio', 'alto', 'ultra'];
  const NOME = { basico: 'Básico', medio: 'Médio', alto: 'Alto', ultra: 'Ultra' };
  const TETO = { basico: 0, medio: 40, alto: 120, ultra: 260 };          // partículas vivas ao mesmo tempo
  const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function detecta() {
    if (reduz) return 'basico';
    const nuc = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
    const cel = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    if (nuc <= 2 || mem <= 2) return 'basico';
    if (cel || nuc <= 4) return 'medio';
    return nuc >= 8 && mem >= 8 ? 'ultra' : 'alto';
  }
  let nivel;
  try { nivel = localStorage.getItem(KEY); } catch (e) { /* sem armazenamento */ }
  if (!NIVEIS.includes(nivel)) nivel = detecta();
  if (reduz) nivel = 'basico';
  const aplica = () => { document.documentElement.dataset.fx = nivel; };
  aplica();

  function define(n) {
    if (!NIVEIS.includes(n)) return;
    nivel = n; aplica();
    try { localStorage.setItem(KEY, n); } catch (e) { /* */ }
    document.dispatchEvent(new CustomEvent('tcg-fx', { detail: n }));
  }

  // ---------- partículas (um canvas fixo por cima de tudo, só existe enquanto há partícula) ----------
  let cv = null, ctx = null, parts = [], rodando = false;
  function tela() {
    if (cv) return;
    cv = document.createElement('canvas');
    cv.className = 'fx-camada'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:950';
    document.body.append(cv); ctx = cv.getContext('2d'); ajusta();
  }
  function ajusta() { if (!cv) return; const d = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  addEventListener('resize', ajusta);

  function emite(x, y, o) {
    const teto = TETO[nivel]; if (!teto) return 0;
    o = o || {};
    const n = Math.min(o.n || 18, teto - parts.length); if (n <= 0) return 0;
    tela();
    const cores = [].concat(o.cor || '#ffd27a');
    for (let i = 0; i < n; i++) {
      const a = o.ang != null ? o.ang + (Math.random() - .5) * (o.abre || Math.PI * 2) : Math.random() * Math.PI * 2;
      const v = (o.vel || 3) * (.4 + Math.random() * .8);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.sobe || 0), g: o.g == null ? .08 : o.g,
        r: (o.tam || 2.4) * (.6 + Math.random() * .8), vida: 0, max: (o.dura || 50) * (.7 + Math.random() * .6),
        cor: cores[i % cores.length], forma: o.forma || 'ponto' });
    }
    if (!rodando) { rodando = true; requestAnimationFrame(passo); }
    return n;
  }
  function passo() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = 'lighter';
    parts = parts.filter((p) => {
      p.vida++; if (p.vida > p.max) return false;
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .97;
      const k = 1 - p.vida / p.max;
      ctx.globalAlpha = k; ctx.fillStyle = p.cor;
      if (p.forma === 'risco') { ctx.strokeStyle = p.cor; ctx.lineWidth = p.r * .7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.5 + k * .5), 0, 6.283); ctx.fill(); }
      return true;
    });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (parts.length) requestAnimationFrame(passo);
    else { rodando = false; cv.remove(); cv = null; ctx = null; }
  }
  const centro = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // receitas prontas (uma cor por raridade: UL dourado, UR prateado, SR violeta, R azul, U perolado)
  const COR_RAR = { UL: ['#ffd36b', '#fff1b8', '#ffae2e'], UR: ['#e8eef7', '#ffffff', '#aab8cc'], SR: ['#c08cff', '#e6d2ff'],
    R: ['#7cc0ff', '#cfe8ff'], U: ['#ffe9f6', '#d8f4ff', '#fff6d0'], C: ['#e8d6b0'] };
  const E = {
    get nivel() { return nivel; }, NIVEIS, NOME, define, detecta, reduz, COR_RAR, emite,
    impacto(el, cor) { const [x, y] = el.getBoundingClientRect ? centro(el) : el; emite(x, y, { n: 26, cor: cor || ['#fff2c0', '#ff9a3c'], vel: 5, forma: 'risco', g: .05, dura: 32 }); },
    destroi(el) { const [x, y] = centro(el); emite(x, y, { n: 50, cor: ['#ff6a3c', '#ffd27a', '#5a3a2a'], vel: 4, g: .12, dura: 60, tam: 3 }); },
    brilhoRaridade(el, rar) { const [x, y] = centro(el); emite(x, y, { n: rar === 'UL' || rar === 'U' ? 60 : rar === 'UR' ? 40 : 20, cor: COR_RAR[rar] || COR_RAR.C, vel: 3.5, g: -.02, dura: 70, sobe: .6 }); },
    // tremida de tela (só a partir do médio)
    tremer(el, f) { if (nivel === 'basico' || !el || !el.animate) return; const k = (f || 6) * (nivel === 'ultra' ? 1 : .7);
      el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${k}px,${-k / 2}px)` }, { transform: `translate(${-k}px,${k / 2}px)` }, { transform: 'translate(0,0)' }], { duration: 260 }); },
  };

  // ---------- arenas ----------
  // A mesma partida mostra a mesma arena nos dois aparelhos: a escolha vem só do id da partida (hash estável).
  // No desafio entre amigos, o desafiante pode escolher (fica gravado no próprio convite).
  // Imagens: fundos pintados de A Origem recortados para a mesa (assets/arenas/o_*.webp). A ORDEM NÃO PODE MUDAR
  // (o sorteio usa a posição); arena nova entra sempre no fim da lista.
  const ARENAS = [
    ['deserto', 'Deserto de Vaníres'], ['valfendra_dia', 'Valfendra'], ['floresta', 'Estrada Verde'], ['ruinas', 'Ruínas do Colosso'],
    ['masmorra', 'Masmorra das Correntes'], ['caverna', 'Caverna dos Cristais'], ['coliseu', 'Coliseu'], ['fortaleza', 'Fortaleza'],
    ['valfendra_noite', 'Valfendra à Noite'], ['catedral', 'Catedral'], ['penhascos', 'Penhascos da Cachoeira'], ['subsolo', 'Subsolo'],
    ['int_templo', 'Templo'], ['acampamento', 'Acampamento Militar'],
  ].map(([id, nome]) => ({ id, nome, img: 'assets/arenas/o_' + id + '.webp?v=20261217' }));
  function hash(s) { let h = 2166136261; s = String(s || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  E.ARENAS = ARENAS;
  E.arena = function (idPartida, escolhida) {
    if (escolhida) { const a = ARENAS.find((x) => x.id === escolhida); if (a) return a; }
    return ARENAS[hash(idPartida) % ARENAS.length];
  };

  window.Efeitos = E;
})();
