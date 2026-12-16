/* Passe da Temporada — painel da Coroa do Rei Okoda (mesmo arquivo no site e em A Origem: src/passe_painel.js).
   Só mostra e pede: XP, nível, Premium e resgates são decididos no servidor (meu_passe / passe_resgatar).
   Uso: PassePainel.abrir({ jogo: 'tcg'|'origem', rpc(nome, args) → Promise, base: prefixo das imagens,
                            aoComprar(plano, meio), aoBooster(cartas, produto), aoFechar() })
        PassePainel.coroa({ titulo, aoClicar }) → botão com a Coroa */
(function () {
  'use strict';
  if (window.PassePainel) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COROA = '<svg viewBox="0 0 64 52" aria-hidden="true" class="pp-svg-coroa"><defs><linearGradient id="ppOuro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".45" stop-color="#f0c75a"/><stop offset="1" stop-color="#9a6b1c"/></linearGradient></defs>'
    + '<path d="M4 16l14 12L32 4l14 24 14-12-6 30H10z" fill="url(#ppOuro)" stroke="#5a3b0c" stroke-width="2.5" stroke-linejoin="round"/>'
    + '<rect x="9" y="42" width="46" height="8" rx="2" fill="url(#ppOuro)" stroke="#5a3b0c" stroke-width="2.5"/>'
    + '<circle cx="32" cy="4.5" r="4" fill="#e0453a" stroke="#5a3b0c" stroke-width="2"/><circle cx="4" cy="16" r="3.5" fill="#4fb3e8" stroke="#5a3b0c" stroke-width="2"/><circle cx="60" cy="16" r="3.5" fill="#4fb3e8" stroke="#5a3b0c" stroke-width="2"/>'
    + '<circle cx="32" cy="34" r="4.5" fill="#e0453a" stroke="#5a3b0c" stroke-width="2"/><circle cx="19" cy="36" r="3" fill="#4fd18b" stroke="#5a3b0c" stroke-width="1.8"/><circle cx="45" cy="36" r="3" fill="#4fd18b" stroke="#5a3b0c" stroke-width="1.8"/></svg>';
  const NOME_JOGO = { tcg: 'TCG — Confronto dos Clãs', origem: 'Origin Survival' };
  const COMO_XP = {
    tcg: 'Cada partida válida (PvP ou contra a IA online) vale <b>40 XP</b>, mais <b>20 XP</b> se você vencer. Contam até 10 partidas por dia.',
    origem: 'Jogue conectado à sua Conta Vaníres: o primeiro progresso salvo do dia vale <b>150 XP</b> e cada novo progresso salvo vale <b>25 XP</b> (até 6 por dia).',
  };
  const GRAU = { rara: 'Rara', especial: 'Especial', lendaria: 'Lendária' };

  let css = false;
  function estilo() {
    if (css) return; css = true;
    const s = document.createElement('style');
    s.textContent = `
.pp-fundo{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(ellipse at 50% 0,#3a2a10 0,#120c06 55%,#070503 100%);color:#f3e6c8;font-family:"EB Garamond","Palatino Linotype",Georgia,serif;display:flex;flex-direction:column;overflow:hidden;animation:ppEntra .25s ease-out}
@keyframes ppEntra{from{transform:scale(1.02)}to{transform:none}}
.pp-fundo *{box-sizing:border-box}
.pp-topo{display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid #6b4f1d;background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.15))}
.pp-topo .pp-svg-coroa{width:46px;height:38px;filter:drop-shadow(0 0 8px rgba(255,200,80,.6))}
.pp-titulo{flex:1;min-width:0}.pp-titulo b{display:block;font-family:Cinzel,"Palatino Linotype",serif;font-size:1.25rem;letter-spacing:.08em;color:#ffe08a;text-shadow:0 2px 6px #000}
.pp-titulo small{color:#cdb88a;font-size:.9rem}
.pp-x{background:none;border:1px solid #8a6a2c;color:#ffe08a;font-size:1.5rem;width:42px;height:42px;border-radius:50%;cursor:pointer;flex:none}
.pp-x:hover{background:rgba(255,224,138,.12)}
.pp-corpo{flex:1;overflow:auto;padding:14px 16px 20px;display:flex;flex-direction:column;gap:14px}
.pp-decreto{text-align:center;font-style:italic;color:#e9cf8f;margin:0;font-size:1.02rem}
.pp-resumo{display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center;background:rgba(0,0,0,.35);border:1px solid #6b4f1d;border-radius:14px;padding:14px}
.pp-escudo{width:84px;height:94px;display:grid;place-items:center;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 84 94'%3E%3Cpath d='M42 2l38 12v30c0 24-17 40-38 48C21 84 4 68 4 44V14z' fill='%23271a08' stroke='%23e0b452' stroke-width='3'/%3E%3C/svg%3E") center/contain no-repeat;font-family:Cinzel,serif;color:#ffe08a;text-align:center;line-height:1}
.pp-escudo small{display:block;font-size:.7rem;letter-spacing:.1em;color:#cdb88a}.pp-escudo b{font-size:2rem}
.pp-xp{min-width:0}.pp-barra{height:16px;border-radius:9px;background:#21170a;border:1px solid #6b4f1d;overflow:hidden;margin:6px 0}
.pp-barra i{display:block;height:100%;background:linear-gradient(90deg,#b8862b,#ffe08a);box-shadow:0 0 10px rgba(255,210,100,.7)}
.pp-xp p{margin:0;color:#cdb88a;font-size:.92rem}
.pp-prem{text-align:center}
.pp-btn{font:inherit;font-weight:600;cursor:pointer;border-radius:10px;padding:9px 16px;border:1px solid #c99a3e;background:linear-gradient(180deg,#f5d27a,#b8862b);color:#2a1a04;box-shadow:0 2px 0 #5a3b0c}
.pp-btn:hover{filter:brightness(1.08)}.pp-btn:disabled{opacity:.55;cursor:default;filter:none}
.pp-btn.sec{background:rgba(0,0,0,.35);color:#ffe08a}
.pp-btn.grande{font-family:Cinzel,serif;font-size:1.02rem;letter-spacing:.05em;padding:12px 20px}
.pp-ativo{display:inline-block;padding:8px 14px;border-radius:10px;border:1px solid #f0c75a;background:rgba(240,199,90,.12);color:#ffe08a;font-family:Cinzel,serif}
.pp-trilho-caixa{position:relative;background:rgba(0,0,0,.3);border:1px solid #6b4f1d;border-radius:14px;padding:10px 0 10px 86px}
.pp-rotulos{position:absolute;left:0;top:10px;bottom:10px;width:86px;display:grid;grid-template-rows:1fr 34px 1fr;padding:0 6px;z-index:2;background:linear-gradient(90deg,#1a1208 80%,transparent)}
.pp-rotulos span{display:flex;align-items:center;justify-content:center;text-align:center;font-family:Cinzel,serif;font-size:.78rem;letter-spacing:.06em;border-radius:10px}
.pp-rotulos .g{color:#d9e6f0;border:1px solid #4d6170;background:rgba(80,110,130,.15)}.pp-rotulos .p{color:#ffe08a;border:1px solid #c99a3e;background:rgba(240,199,90,.12)}
.pp-trilho{display:flex;gap:8px;overflow-x:auto;padding:0 12px 8px;scroll-behavior:smooth;scrollbar-color:#8a6a2c transparent}
.pp-col{flex:none;width:118px;display:grid;grid-template-rows:auto 34px auto;gap:6px}
.pp-nv{position:relative;display:grid;place-items:center}
.pp-nv::before{content:"";position:absolute;left:-8px;right:0;top:50%;height:4px;background:#3b2c14;transform:translateY(-50%)}
.pp-col.ok .pp-nv::before{background:linear-gradient(90deg,#b8862b,#ffe08a)}
.pp-nv b{position:relative;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#21170a;border:2px solid #6b4f1d;font-family:Cinzel,serif;font-size:.85rem;color:#cdb88a}
.pp-col.ok .pp-nv b{background:#f0c75a;color:#2a1a04;border-color:#fff1b8}
.pp-col.atual .pp-nv b{box-shadow:0 0 0 4px rgba(255,224,138,.35)}
.pp-cel{position:relative;min-height:138px;border-radius:12px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;background:linear-gradient(180deg,#2a3640,#151c22);border:1px solid #4d6170}
.pp-cel.premium{background:linear-gradient(180deg,#4a3410,#1e1507);border-color:#c99a3e}
.pp-cel.vazia{background:rgba(255,255,255,.02);border-style:dashed;opacity:.5}
.pp-cel img{width:58px;height:58px;object-fit:contain;filter:drop-shadow(0 3px 6px #000)}
.pp-cel .pp-gema{font-size:2.3rem;line-height:58px;filter:drop-shadow(0 0 8px rgba(110,200,255,.7))}
.pp-cel small{font-size:.78rem;line-height:1.15;color:#efe2c2}.pp-cel em{font-style:normal;font-size:.7rem;color:#cdb88a}
.pp-cel .pp-btn{padding:4px 10px;font-size:.82rem;margin-top:auto}
.pp-cel.pode{box-shadow:0 0 0 2px #ffe08a,0 0 18px rgba(255,210,100,.55);animation:ppBrilho 1.6s infinite}
@keyframes ppBrilho{50%{box-shadow:0 0 0 2px #ffe08a,0 0 28px rgba(255,210,100,.85)}}
.pp-cel.feito::after{content:"✔";position:absolute;inset:0;display:grid;place-items:center;font-size:2.4rem;color:#7fe08a;background:rgba(0,0,0,.55);border-radius:12px;text-shadow:0 2px 6px #000}
.pp-cel.bloq .pp-cad{position:absolute;top:6px;right:6px;font-size:.95rem}
.pp-rodape{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}
.pp-rodape p{margin:0;color:#cdb88a;font-size:.92rem;flex:1;min-width:240px}
.pp-planos{position:absolute;inset:0;z-index:5;background:rgba(5,3,1,.88);display:grid;place-items:center;padding:16px;overflow:auto}
.pp-planos-caixa{max-width:760px;width:100%;background:#1a1208;border:1px solid #c99a3e;border-radius:16px;padding:18px;text-align:center}
.pp-planos-caixa h3{font-family:Cinzel,serif;color:#ffe08a;margin:.2em 0}
.pp-planos-lista{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:14px 0}
.pp-plano{border:1px solid #6b4f1d;border-radius:12px;padding:14px;background:rgba(0,0,0,.35);display:flex;flex-direction:column;gap:8px;align-items:center}
.pp-plano b{font-family:Cinzel,serif;color:#ffe08a}.pp-plano .pp-preco{font-size:1.3rem;color:#fff}
.pp-aviso{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);z-index:9;background:#21170a;border:1px solid #c99a3e;color:#ffe08a;padding:10px 16px;border-radius:10px;box-shadow:0 6px 20px #000;max-width:90%;text-align:center}
.pp-carregando{display:grid;place-items:center;flex:1;color:#cdb88a}
.pp-coroa-btn{position:fixed;z-index:2147482000;width:58px;height:58px;border-radius:50%;border:2px solid #c99a3e;background:radial-gradient(circle at 50% 35%,#3a2a10,#120c06);box-shadow:0 4px 14px rgba(0,0,0,.7),0 0 16px rgba(255,200,80,.35);cursor:pointer;display:grid;place-items:center;padding:0;animation:ppPulso 2.4s infinite}
.pp-coroa-btn .pp-svg-coroa{width:36px;height:30px}
.pp-coroa-btn span{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);font:700 .62rem Cinzel,serif;letter-spacing:.06em;color:#2a1a04;background:#f0c75a;border-radius:6px;padding:1px 5px;white-space:nowrap}
@keyframes ppPulso{50%{box-shadow:0 4px 14px rgba(0,0,0,.7),0 0 26px rgba(255,210,100,.75)}}
.pp-abas{display:flex;gap:6px;padding:8px 16px;border-bottom:1px solid #6b4f1d;overflow-x:auto;background:rgba(0,0,0,.25)}
.pp-aba{font:600 .95rem Cinzel,"Palatino Linotype",serif;letter-spacing:.04em;cursor:pointer;border-radius:10px 10px 4px 4px;padding:8px 16px;border:1px solid #6b4f1d;background:rgba(0,0,0,.35);color:#cdb88a;white-space:nowrap}
.pp-aba.ativa{background:linear-gradient(180deg,#f5d27a,#b8862b);color:#2a1a04;border-color:#fff1b8}
.pp-aba:hover{filter:brightness(1.12)}
@media (max-width:640px){.pp-resumo{grid-template-columns:auto 1fr}.pp-prem{grid-column:1/-1}.pp-col{width:100px}.pp-cel{min-height:124px}.pp-cel img{width:48px;height:48px}.pp-titulo b{font-size:1rem}.pp-trilho-caixa{padding-left:64px}.pp-rotulos{width:64px}.pp-rotulos span{font-size:.62rem}}
`;
    document.head.append(s);
  }

  function coroa(o) {
    estilo();
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pp-coroa-btn'; b.title = (o && o.titulo) || 'Passe da Temporada';
    b.setAttribute('aria-label', b.title);
    b.innerHTML = COROA + '<span>PASSE</span>';
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); if (o && o.aoClicar) o.aoClicar(); });
    return b;
  }

  let aberto = null;
  function abrir(o) {
    estilo();
    if (aberto) fechar();
    const el = document.createElement('div');
    el.className = 'pp-fundo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Passe da Temporada');
    el.innerHTML = `<header class="pp-topo">${COROA}<div class="pp-titulo"><b>PASSE DA TEMPORADA</b><small>${esc(NOME_JOGO[o.jogo] || '')}</small></div>
      <button type="button" class="pp-x" aria-label="Fechar">×</button></header>${abasHTML(o, 'passe')}<div class="pp-corpo"><div class="pp-carregando">Abrindo o Passe…</div></div>`;
    document.body.append(el);
    // o painel por cima do jogo: teclas não passam para o jogo; Esc fecha
    const teclas = (e) => { if (!el.isConnected) return; e.stopPropagation(); if (e.key === 'Escape' && e.type === 'keydown') { e.preventDefault(); fechar(); } };
    window.addEventListener('keydown', teclas, true); window.addEventListener('keyup', teclas, true);
    aberto = { el, o, teclas };
    el.querySelector('.pp-x').addEventListener('click', fechar);
    // abas extras (menu da Coroa): fecha o Passe e abre o painel da aba escolhida
    el.querySelectorAll('[data-pp-aba]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.ppAba; if (id === 'passe') return;
      fechar(); if (o.aoAba) o.aoAba(id);
    }));
    carregar();
  }
  // Menu da Coroa: o.abas = [{ id, rotulo }] (a 1ª é sempre o Passe). Sem o.abas, o painel fica como antes.
  function abasHTML(o, atual) {
    if (!o || !o.abas || !o.abas.length) return '';
    const lista = [{ id: 'passe', rotulo: '👑 Passe' }].concat(o.abas.filter((a) => a.id !== 'passe'));
    return '<nav class="pp-abas" role="tablist">' + lista.map((a) => `<button type="button" role="tab" class="pp-aba${a.id === atual ? ' ativa' : ''}" aria-selected="${a.id === atual}" data-pp-aba="${esc(a.id)}">${esc(a.rotulo)}</button>`).join('') + '</nav>';
  }
  function fechar() {
    if (!aberto) return;
    const { el, o, teclas } = aberto; aberto = null;
    window.removeEventListener('keydown', teclas, true); window.removeEventListener('keyup', teclas, true);
    el.remove();
    if (o.aoFechar) try { o.aoFechar(); } catch (e) { /* */ }
  }
  function aviso(msg) {
    if (!aberto) return;
    let a = aberto.el.querySelector('.pp-aviso');
    if (!a) { a = document.createElement('div'); a.className = 'pp-aviso'; a.setAttribute('role', 'status'); aberto.el.append(a); }
    a.textContent = msg; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.remove(), 4200);
  }
  const img = (src) => (!src ? '' : /^(https?:|data:)/.test(src) ? src : (aberto.o.base || '') + src);
  const dataBR = (iso) => new Date(iso).toLocaleDateString('pt-BR');

  async function carregar() {
    if (!aberto) return;
    const { el, o } = aberto, corpo = el.querySelector('.pp-corpo');
    let P;
    try { P = await o.rpc('meu_passe', { p_jogo: o.jogo }); } catch (e) { corpo.innerHTML = `<div class="pp-carregando"><p>Não foi possível abrir o Passe: ${esc(e.message)}</p><button class="pp-btn" type="button" data-de-novo>Tentar de novo</button></div>`; corpo.querySelector('[data-de-novo]').onclick = carregar; return; }
    if (!aberto || aberto.el !== el) return;
    if (!P || !P.temporada) { corpo.innerHTML = '<div class="pp-carregando"><p>O Passe abre na próxima temporada.</p></div>'; return; }
    const R = {}; (P.recompensas || []).forEach((r) => { R[r.nivel + ':' + r.trilha] = r; });
    const nv = P.nivel, prox = Math.min(P.niveis, nv + 1), noNivel = P.xp - nv * P.xp_nivel, max = nv >= P.niveis;
    const pode = (r) => r && !r.resgatado && r.nivel <= nv && (r.trilha === 'gratis' || P.premium);
    const qtdPode = (P.recompensas || []).filter(pode).length;
    const cel = (n, trilha) => {
      const r = R[n + ':' + trilha];
      if (!r) return `<div class="pp-cel ${trilha} vazia"></div>`;
      const alc = n <= nv, bloq = trilha === 'premium' && !P.premium;
      const vis = r.tipo === 'diamantes' ? '<span class="pp-gema">💎</span>' : `<img src="${esc(img(r.imagem))}" alt="" loading="lazy">`;
      const sub = r.tipo === 'diamantes' ? '' : r.tipo === 'booster' ? (r.qtd > 1 ? `<em>${r.qtd} pacotes</em>` : '<em>6 cartas</em>') : `<em>${esc(GRAU[r.grau] || '')} · vai para o Depósito</em>`;
      return `<div class="pp-cel ${trilha}${r.resgatado ? ' feito' : pode(r) ? ' pode' : ''}${bloq ? ' bloq' : ''}">${bloq ? '<span class="pp-cad" title="Passe Premium">🔒</span>' : ''}
        ${vis}<small>${esc(r.nome)}</small>${sub}
        ${pode(r) ? `<button type="button" class="pp-btn" data-resgatar="${n}:${trilha}">Resgatar</button>` : !r.resgatado && !alc ? `<em>Nível ${n}</em>` : ''}</div>`;
    };
    let cols = '';
    for (let n = 1; n <= P.niveis; n++) cols += `<div class="pp-col${n <= nv ? ' ok' : ''}${n === prox && !max ? ' atual' : ''}" data-nv="${n}">${cel(n, 'gratis')}<div class="pp-nv"><b>${n}</b></div>${cel(n, 'premium')}</div>`;
    corpo.innerHTML = `
      <p class="pp-decreto">“Por ordem do Rei Okoda de Vaníres, está aberto o Passe da ${esc(P.temporada.nome)}.”</p>
      <section class="pp-resumo">
        <div class="pp-escudo"><div><small>NÍVEL</small><b>${nv}</b></div></div>
        <div class="pp-xp"><b>${esc(P.temporada.nome)}</b>${P.temporada.fim ? ` · termina em ${dataBR(P.temporada.fim)}` : ''}
          <div class="pp-barra"><i style="width:${max ? 100 : Math.round((noNivel / P.xp_nivel) * 100)}%"></i></div>
          <p>${max ? 'Nível máximo alcançado!' : `${noNivel} / ${P.xp_nivel} XP · faltam ${P.xp_nivel - noNivel} XP para o nível ${prox}`} · total ${P.xp} XP</p></div>
        <div class="pp-prem">${P.premium ? `<span class="pp-ativo">👑 PREMIUM ATIVO</span><p style="margin:.4em 0 0;color:#cdb88a;font-size:.85rem">até ${dataBR(P.premium_ate)}</p>`
          : P.logado ? '<button type="button" class="pp-btn grande" data-planos>👑 ATIVAR PREMIUM</button>' : '<p>Entre na Conta Vaníres para jogar o Passe.</p>'}</div>
      </section>
      <div class="pp-trilho-caixa"><div class="pp-rotulos"><span class="g">GRÁTIS</span><span></span><span class="p">👑 PREMIUM</span></div><div class="pp-trilho">${cols}</div></div>
      <div class="pp-rodape"><p>${COMO_XP[o.jogo] || ''}</p>${qtdPode ? `<button type="button" class="pp-btn grande" data-tudo>Resgatar tudo (${qtdPode})</button>` : ''}</div>`;
    const tr = corpo.querySelector('.pp-trilho'), alvo = corpo.querySelector(`[data-nv="${Math.max(1, nv - 1)}"]`);
    if (tr && alvo) { tr.style.scrollBehavior = 'auto'; tr.scrollLeft = Math.max(0, alvo.offsetLeft - tr.offsetLeft - 12); tr.style.scrollBehavior = ''; }
    corpo.querySelectorAll('[data-resgatar]').forEach((b) => b.addEventListener('click', () => { const [n, t] = b.dataset.resgatar.split(':'); resgatar([{ nivel: +n, trilha: t }], b); }));
    const tudo = corpo.querySelector('[data-tudo]');
    tudo && tudo.addEventListener('click', () => resgatar((P.recompensas || []).filter(pode), tudo));
    const pl = corpo.querySelector('[data-planos]');
    pl && pl.addEventListener('click', () => planos(P));
  }

  async function resgatar(lista, botao) {
    if (!aberto) return;
    const o = aberto.o; botao.disabled = true;
    const cartas = []; let prodBooster = null, diam = 0, itens = 0, erro = null;
    for (const r of lista) {
      try {
        const x = await o.rpc('passe_resgatar', { p_jogo: o.jogo, p_nivel: r.nivel, p_trilha: r.trilha });
        if (x && x.cartas) { cartas.push(...x.cartas); prodBooster = x.produto; }
        if (x && x.diamantes) diam += x.diamantes;
        if (x && x.item) itens++;
      } catch (e) { erro = e.message; break; }
    }
    await carregar();
    const partes = [];
    if (diam) partes.push(`+${diam} 💎`);
    if (cartas.length) partes.push(`${cartas.length} cartas na sua coleção`);
    if (itens) partes.push(`${itens} ${itens > 1 ? 'itens vão' : 'item vai'} para o Depósito do jogo`);
    aviso(erro ? erro : partes.length ? 'Recebido: ' + partes.join(' · ') : 'Recompensa recebida.');
    if (cartas.length && o.aoBooster) o.aoBooster(cartas, prodBooster);
  }

  function planos(P) {
    if (!aberto) return;
    const { el, o } = aberto;
    const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    const caixa = document.createElement('div'); caixa.className = 'pp-planos';
    caixa.innerHTML = `<div class="pp-planos-caixa">${COROA.replace('pp-svg-coroa', 'pp-svg-coroa" style="width:60px;height:50px')}
      <h3>Passe Premium</h3><p>Libera a trilha 👑 Premium da temporada, inclusive as recompensas dos níveis que você já alcançou. Vale por 30 dias, <b>sem renovação automática</b>.</p>
      <div class="pp-planos-lista">${(P.planos || []).map((p) => `<div class="pp-plano"><b>${esc(p.nome)}</b>
        <span class="pp-preco">${brl(p.preco_centavos)}${p.preco_diamantes ? ` <small style="color:#9fe3ff">ou 💎 ${p.preco_diamantes}</small>` : ''}</span>
        <button type="button" class="pp-btn" data-pix="${esc(p.id)}">Pagar com Pix</button>
        ${p.preco_diamantes ? `<button type="button" class="pp-btn sec" data-dia="${esc(p.id)}">Pagar com 💎 Diamantes</button>` : ''}</div>`).join('')}</div>
      <button type="button" class="pp-btn sec" data-voltar>Voltar ao Passe</button></div>`;
    el.append(caixa);
    caixa.querySelector('[data-voltar]').onclick = () => caixa.remove();
    caixa.querySelectorAll('[data-pix],[data-dia]').forEach((b) => b.addEventListener('click', () => {
      const p = P.planos.find((x) => x.id === (b.dataset.pix || b.dataset.dia));
      if (o.aoComprar) o.aoComprar(p, b.dataset.pix ? 'pix' : 'diamantes');
    }));
  }

  window.PassePainel = { abrir, fechar, coroa, recarregar: carregar, aviso, aberto: () => !!aberto, abasHTML, estilo };
})();
