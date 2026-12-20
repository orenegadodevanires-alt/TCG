/* Cena de batalha do duelo (16/12/2026, pedido do autor: "batalha como Final Fantasy / Pokémon").
   Um palco fixo entre os dois campos, do começo ao fim da partida: a arena, os personagens que estão em campo
   (sprites do Origin/Gemini; sem sprite, o retrato da carta), as barras de PE dos dois jogadores e as animações
   do que acontece (invocação, ataque, bloqueio, destruição, dano direto, técnicas, armadilhas, campos, equipamentos).
   O jogador continua controlando só as cartas.
   REGRA DE OURO: nada aqui decide o jogo. O palco espelha o estado (S.j[...].campo, zona, pe) e encena o histórico (S.log)
   DEPOIS que o resultado já existe: contra a IA depois do motor; no PvP depois que o servidor confirmou a jogada.
   - Arena: sorteada pelo id da partida (mesmo resultado nos dois aparelhos). No X1 vale a arena do convite.
   - Carta de Campo: o cenário vira a ilustração do próprio Campo (com luz, partículas e som de ambiente próprios).
   - Técnica / armadilha: a ilustração da carta entra em cena (cut-in) e o efeito usa as animações de A Origem
     (fogo, gelo, raio, sombra, terra, vazio, arcano, luz, veneno, lâminas), escolhidas pelo texto da carta e
     tingidas com a cor da aura dela.
   - Qualidade segue o modo gráfico (Efeitos.nivel): Básico = só o essencial; Médio = luz e névoa; Alto/Ultra = tudo
     (partículas do cenário, raios de luz, câmera lenta no fundo, sombras e contorno nos personagens).
   - Desligável no painel ♪ ("Cena de batalha animada").
   duelo.js: CombateHolo.solta() antes de redesenhar a mesa e CombateHolo.depoisDoRender(mesa, J) depois. */
(function () {
  'use strict';
  const DB = window.DB;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const E = () => window.Efeitos;
  const som = (ref, v) => { try { window.TCGSom && window.TCGSom.efeito(ref, v); } catch (e) { /* som nunca quebra a mesa */ } };
  const ligado = () => !(window.TCGSom && window.TCGSom.cfg && window.TCGSom.cfg.holoCombate === false);
  const nivel = () => (E() ? E().nivel : 'basico');
  const basico = () => nivel() === 'basico';
  const alto = () => nivel() === 'alto' || nivel() === 'ultra';

  // ---------- estilos ----------
  const css = document.createElement('style');
  css.textContent = `
  .dl-mesa.dl-arena{background:linear-gradient(180deg,rgba(8,6,4,.86),rgba(8,6,4,.7) 45%,rgba(8,6,4,.88)),var(--arena) center/cover no-repeat;border-radius:12px;transition:background-image .8s}
  .dl-palco-slot{width:100%;margin:2px 0 8px}
  .pl{position:relative;width:100%;height:clamp(180px,32vh,320px);border-radius:12px;overflow:hidden;border:1px solid rgba(201,154,62,.65);
    box-shadow:0 6px 24px rgba(0,0,0,.6),inset 0 0 40px rgba(0,0,0,.45);background:#120c06;pointer-events:none;user-select:none;isolation:isolate}
  .pl-bg{position:absolute;inset:-4%;background:#120c06 center 62%/cover no-repeat;z-index:0;will-change:transform,opacity}
  .pl-bg.campo{background-position:center 38%}
  [data-fx=alto] .pl-bg,[data-fx=ultra] .pl-bg{animation:plCam 34s ease-in-out infinite alternate}
  .pl-bg.vivo,[data-fx] .pl-bg.vivo{animation:plCamV 40s ease-in-out infinite alternate}
  @keyframes plCamV{0%{transform:scale(1)}100%{transform:scale(1.03)}}
  @keyframes plCam{0%{transform:scale(1) translate(0,0)}100%{transform:scale(1.07) translate(-1.6%,-1%)}}
  .pl-base .pl-fig::after{content:"";position:absolute;z-index:-1;bottom:-9%;left:-6%;right:-6%;height:20%;border-radius:50%;
    background:radial-gradient(ellipse at 50% 38%,#8a7a68 0,#5e5143 38%,#3a3029 62%,rgba(28,22,18,.92) 74%,rgba(0,0,0,0) 76%);
    box-shadow:inset 0 3px 0 rgba(255,236,200,.22),0 6px 10px rgba(0,0,0,.55)}
  .pl-base[data-base=muralha] .pl-fig::after{background:radial-gradient(ellipse at 50% 38%,#7d7f86 0,#56585f 38%,#35363b 62%,rgba(22,22,26,.92) 74%,rgba(0,0,0,0) 76%)}
  .pl-base .pl-fig.larga::after{left:4%;right:4%}
  .pl-chao{position:absolute;left:0;right:0;bottom:0;height:42%;z-index:1;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.42));pointer-events:none}
  .pl-luz{position:absolute;inset:0;z-index:3;pointer-events:none;mix-blend-mode:soft-light;opacity:.9;background:radial-gradient(ellipse 70% 90% at var(--lx,70%) var(--ly,8%),var(--lc,rgba(255,230,170,.9)),rgba(0,0,0,0) 70%)}
  .pl-luz.pisca{animation:plPisca 2.6s steps(12) infinite}
  @keyframes plPisca{0%,100%{opacity:.9}30%{opacity:.72}55%{opacity:1}80%{opacity:.8}}
  .pl-raios{position:absolute;inset:-20% -10%;z-index:3;pointer-events:none;mix-blend-mode:screen;opacity:0;
    background:repeating-linear-gradient(105deg,rgba(255,240,200,0) 0 7%,rgba(255,240,200,.13) 9%,rgba(255,240,200,0) 13%);animation:plRaios 9s ease-in-out infinite alternate}
  @keyframes plRaios{0%{opacity:.25;transform:translateX(-3%)}100%{opacity:.6;transform:translateX(3%)}}
  .pl-nevoa{position:absolute;left:-50%;right:-50%;bottom:4%;height:46%;z-index:3;pointer-events:none;opacity:.55;filter:blur(6px);
    background:radial-gradient(ellipse 30% 40% at 20% 60%,rgba(220,225,235,.45),rgba(0,0,0,0) 70%),radial-gradient(ellipse 34% 42% at 62% 50%,rgba(220,225,235,.35),rgba(0,0,0,0) 70%),radial-gradient(ellipse 26% 36% at 88% 65%,rgba(220,225,235,.4),rgba(0,0,0,0) 70%);
    animation:plNevoa 26s linear infinite}
  @keyframes plNevoa{0%{transform:translateX(0)}100%{transform:translateX(-33%)}}
  .pl-vinheta{position:absolute;inset:0;z-index:4;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(0,0,0,.55));}
  .pl-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .pl-cv.fundo{z-index:2}.pl-cv.frente{z-index:7}
  [data-fx=basico] .pl-raios,[data-fx=basico] .pl-nevoa,[data-fx=basico] .pl-luz{display:none}
  [data-fx=medio] .pl-raios{display:none}
  .pl::after{content:"";position:absolute;inset:0;z-index:4;background:linear-gradient(180deg,rgba(0,0,0,.25),rgba(0,0,0,0) 30%,rgba(0,0,0,0) 62%,rgba(0,0,0,.5));pointer-events:none}
  .pl-rot{position:absolute;top:6px;left:50%;transform:translateX(-50%);z-index:8;font:700 12px Cinzel,Georgia,serif;letter-spacing:.08em;color:#f3dc9c;
    background:rgba(10,7,4,.6);border:1px solid rgba(201,154,62,.5);border-radius:10px;padding:2px 10px;white-space:nowrap;transition:color .4s,border-color .4s}
  .pl-rot.campo{color:#bff3c8;border-color:rgba(120,220,150,.7)}
  .pl-figs{position:absolute;inset:0;z-index:5}
  .pl-fig{position:absolute;height:calc(46% * var(--alt,1));aspect-ratio:3/4;display:flex;align-items:flex-end;justify-content:center;transition:left .4s,right .4s,bottom .4s}
  .pl-fig.tras{height:calc(39% * var(--alt,1));filter:brightness(.86)}
  /* sombra de contato: escura e justa embaixo dos pés (é ela que "cola" o personagem no chão) */
  .pl-fig::before{content:"";position:absolute;z-index:0;bottom:-3%;left:14%;right:14%;height:8%;border-radius:50%;
    background:radial-gradient(ellipse,rgba(0,0,0,.88),rgba(0,0,0,.55) 40%,rgba(0,0,0,0) 72%);animation:plSombra 2.4s ease-in-out infinite}
  .pl-fig::after{content:"";position:absolute;z-index:0;bottom:-6%;left:2%;right:2%;height:14%;border-radius:50%;background:radial-gradient(ellipse,rgba(0,0,0,.38),rgba(0,0,0,0) 70%)}
  @keyframes plSombra{50%{transform:scaleX(.94);opacity:.9}}
  .pl-fig.larga{aspect-ratio:4/3;height:calc(40% * var(--alt,1))}
  .pl-fig.larga::before{left:12%;right:12%}
  .pl-corpo{position:relative;z-index:1;height:100%;width:100%}
  .pl-corpo .spr{position:absolute;bottom:0;left:0;right:0;margin:0 auto;height:100%;background-repeat:no-repeat;background-position:0 50%;image-rendering:pixelated;transform:translateX(var(--dx,0))}
  /* sombra projetada: a silhueta do próprio sprite deitada no chão, inclinada para longe da luz */
  .pl-corpo .spr.sombra{transform-origin:50% 100%;transform:translateX(var(--dx,0)) scaleY(.3) skewX(-52deg);filter:brightness(0) blur(1px)!important;opacity:.62;pointer-events:none}
  [data-fx=basico] .pl-corpo .spr.sombra{display:none}
  [data-fx=alto] .pl-corpo .spr:not(.sombra),[data-fx=ultra] .pl-corpo .spr:not(.sombra){filter:drop-shadow(0 0 1px rgba(0,0,0,.95)) drop-shadow(var(--rim,2px) -1px 2px var(--rimc,rgba(255,220,150,.35)))}
  .pl-fig.d{--rim:-2px}
  .pl-fig.d .spr{transform:scaleX(-1) translateX(var(--dx,0))}
  .pl-fig.d .spr.sombra{transform:scaleX(-1) translateX(var(--dx,0)) scaleY(.3) skewX(-52deg)}
  .pl-corpo .ret{position:absolute;inset:4% 6% 0;background-size:cover;background-position:center 22%;border-radius:46% 46% 10px 10px/34% 34% 10px 10px;border:2px solid var(--rar,#b9a27a);
    box-shadow:0 0 12px var(--rar,#b9a27a),0 10px 8px -4px rgba(0,0,0,.7)}
  .pl-corpo .ret.ficha{background-size:70%;background-repeat:no-repeat;background-color:rgba(20,14,8,.85)}
  @keyframes plFlutua{50%{transform:translateY(-3%)}}
  /* o personagem (avatar) de cada jogador: em pé no fundo do seu lado; ataques diretos aos PE acertam nele */
  /* general do exército: coluna própria na ponta de cada lado (as cartas ficam mais para dentro), sobre um estrado dourado, com estandarte e coroa */
  .pl-av{position:absolute;bottom:21%;height:46%;aspect-ratio:288/566;z-index:3;pointer-events:none}
  .pl-av.e{left:.6%}.pl-av.d{right:.6%}
  .pl-av::before{content:"";position:absolute;z-index:0;bottom:-5%;left:-6%;right:-6%;height:11%;border-radius:50%;
    background:radial-gradient(ellipse,rgba(255,214,120,.55),rgba(160,110,30,.35) 45%,rgba(0,0,0,0) 72%);box-shadow:0 0 14px rgba(255,200,90,.35);border:1px solid rgba(255,214,120,.55)}
  .pl-av-band{position:absolute;z-index:0;bottom:2%;width:3px;height:92%;background:linear-gradient(#e8c66a,#6b4a1e);border-radius:2px}
  .pl-av.e .pl-av-band{right:-4%}.pl-av.d .pl-av-band{left:-4%}
  .pl-av-band::after{content:"";position:absolute;top:2%;width:340%;height:30%;background:var(--band,#2f5fa8);clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%);
    box-shadow:inset 0 0 0 1px rgba(255,214,120,.7);animation:plBandeira 2.6s ease-in-out infinite;transform-origin:0 0}
  .pl-av.e .pl-av-band::after{left:3px}.pl-av.d .pl-av-band::after{right:3px;transform-origin:100% 0}
  .pl-av.d{--band:#a8312f}
  @keyframes plBandeira{50%{transform:skewY(4deg) scaleX(.92)}}
  .pl-av-coroa{position:absolute;z-index:2;top:-9%;left:50%;transform:translateX(-50%);font-size:clamp(10px,1.6vw,15px);color:#ffd36b;text-shadow:0 0 6px rgba(255,200,90,.9),0 1px 0 #000;white-space:nowrap}
  [data-fx=basico] .pl-av-band::after{animation:none}
  .pl-av-c{position:relative;height:100%;width:100%;transform-origin:50% 100%;animation:plRespira 3.2s ease-in-out infinite}
  .pl-av canvas{display:block;width:100%;height:100%;filter:drop-shadow(0 0 1px rgba(0,0,0,.95)) drop-shadow(var(--rim,2px) -1px 2px var(--rimc,rgba(255,220,150,.35)))}
  .pl-av.d{--rim:-2px}.pl-av.d canvas{transform:scaleX(-1)}
  @keyframes plRespira{50%{transform:scaleY(1.012) translateY(-.4%)}}
  /* derrotado: cai de joelhos, apagado, e o estandarte tomba */
  .pl-av.caido .pl-av-c{animation:none;transform:scaleY(.7) rotate(var(--caiu,10deg));filter:grayscale(.8) brightness(.55);transition:transform .7s cubic-bezier(.5,0,.8,.6),filter .7s}
  .pl-av.d.caido{--caiu:-10deg}
  .pl-av.caido .pl-av-coroa{opacity:0;transition:opacity .4s}
  .pl-av.caido .pl-av-band{transform:rotate(var(--tomba,-35deg));transform-origin:50% 100%;opacity:.6;transition:transform .9s .2s ease-in,opacity .9s}
  .pl-av.d.caido .pl-av-band{--tomba:35deg}
  [data-fx=basico] .pl-av-c{animation:none}
  .pl-pe{position:absolute;bottom:6px;z-index:9;width:min(42%,230px);background:linear-gradient(180deg,rgba(18,40,64,.92),rgba(8,18,30,.92));border:1px solid #6fa8d6;border-radius:6px;
    padding:3px 8px 4px;font:600 12px/1.2 Cinzel,Georgia,serif;color:#e8f4ff;box-shadow:0 2px 8px rgba(0,0,0,.6)}
  .pl-pe.eu{left:6px}.pl-pe.op{right:6px;text-align:right}
  .pl-pe b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pl-pe span{display:block;height:7px;border-radius:4px;background:#0a1a10;border:1px solid #2f5a3c;overflow:hidden;margin:2px 0}
  .pl-pe span i{display:block;height:100%;background:linear-gradient(90deg,#3fbf6a,#9af0a0);transition:width .7s ease}
  .pl-pe.baixo span i{background:linear-gradient(90deg,#c4402c,#ff9a6a)}
  .pl-pe em{font-style:normal;font-size:11px;color:#bfe0ff}
  .pl-pe.davez{border-color:#ffd36b;box-shadow:0 0 10px rgba(255,211,107,.7)}
  .pl-dano{position:absolute;z-index:10;font:800 26px Cinzel,Georgia,serif;color:#ff6a4a;text-shadow:0 0 10px #000,0 0 6px #ff6a4a;transform:translate(-50%,-50%);white-space:nowrap}
  .pl-escudo{position:absolute;inset:4% -6%;border-radius:50%;border:3px solid rgba(160,230,255,.9);box-shadow:0 0 24px rgba(160,230,255,.9),inset 0 0 24px rgba(160,230,255,.6)}
  .pl-golpe{position:absolute;z-index:5;width:46%;aspect-ratio:1;left:27%;top:20%;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.95),rgba(255,220,140,.6) 35%,rgba(255,120,40,0) 70%)}
  .pl-aviso{position:absolute;left:50%;top:22%;transform:translateX(-50%);z-index:10;font:700 14px Cinzel,Georgia,serif;color:#fff1c8;background:rgba(10,7,4,.72);
    border:1px solid rgba(201,154,62,.7);border-radius:8px;padding:3px 12px;white-space:nowrap;max-width:94%;overflow:hidden;text-overflow:ellipsis}
  .pl-flash{position:absolute;inset:0;z-index:11;background:#fff;pointer-events:none}
  /* cut-in da técnica/armadilha: faixa com a ilustração da carta */
  .pl-cut{position:absolute;left:-6%;right:-6%;top:24%;height:40%;z-index:10;overflow:hidden;transform:skewY(-4deg);border-top:2px solid var(--au,#ffd36b);border-bottom:2px solid var(--au,#ffd36b);
    box-shadow:0 0 18px var(--au,#ffd36b),0 0 0 999px rgba(0,0,0,.35)}
  .pl-cut i{position:absolute;inset:-30% 0;background:center 35%/cover no-repeat;transform:skewY(4deg);filter:saturate(1.15) contrast(1.05)}
  .pl-cut b{position:absolute;bottom:6%;z-index:2;font:800 clamp(13px,2.4vw,22px) Cinzel,Georgia,serif;color:#fff;letter-spacing:.04em;transform:skewY(4deg);
    text-shadow:0 0 8px #000,0 0 14px var(--au,#ffd36b),0 2px 0 #000;white-space:nowrap}
  .pl-cut.e b{left:10%}.pl-cut.d b{right:10%;text-align:right}
  .pl-cut s{position:absolute;top:6%;z-index:2;font:800 11px Cinzel,Georgia,serif;text-decoration:none;letter-spacing:.2em;color:#fff;background:var(--au,#c4402c);padding:1px 8px;border-radius:3px;transform:skewY(4deg)}
  .pl-cut.e s{left:10%}.pl-cut.d s{right:10%}
  .pl-cut::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.35),rgba(255,255,255,0));transform:translateX(-100%);animation:plBrilho .9s .15s ease-out forwards}
  @keyframes plBrilho{to{transform:translateX(100%)}}
  .pl.desligado{display:none}
  @media (max-width:600px){.pl{height:clamp(160px,28vh,240px)}.pl-pe{font-size:10px;padding:2px 6px 3px}.pl-pe em{font-size:9px}.pl-dano{font-size:20px}.pl-rot{font-size:10px}.pl-aviso{font-size:11px}}`;
  document.head.append(css);

  // ---------- cartas: nome no histórico -> carta ----------
  const titulo = (c) => (c && c.subtitulo && /personagem/i.test(c.categoria || '') ? `${c.nome} — ${c.subtitulo}` : c && c.nome);
  function acha(nome, S) {
    nome = (nome || '').trim(); if (!nome) return null;
    for (const L of S.j || []) for (const u of (L.campo || []).concat(L.cemiterio || [])) { const c = u && DB.carta[u.id]; if (c && (titulo(c) === nome || c.nome === nome)) return c; }
    return (DB.D.cartas || []).find((c) => titulo(c) === nome) || (DB.D.cartas || []).find((c) => c.nome === nome) || null;
  }
  const COR_RAR = { UL: '#ffd36b', UR: '#e8eef7', SR: '#c08cff', R: '#7cc0ff', U: '#ffd9f2', C: '#b9a27a' };

  // corpo do personagem: sprite (TCG_HOLO) > arte.anim > retrato da carta > emblema (fichas)
  // altura de cada personagem em relação a um adulto (1). Só usa idade/porte que o cânone dá:
  // Zero criança (só a carta de lore), Zero Fozag com 17 anos, Zero Minaga com 22 (adulto), entidades e dragões gigantes; o resto é adulto.
  // Dragões (Abyssol; Zero montado no Mortharyn, o dragão-demônio de ossos) ficam bem maiores que as pessoas.
  const ALT_CARTA = { 'zr-leg01': .64, 'mn-007': 1.5, 'mn-008': 1.5, 'zr-ul03': 1.8 };   // zr-ul03 = Zero montado no Mortharyn (sprite largo, encolhe pela largura)
  const ALT_PERS = { 'zero-fozag': .94, nokarion: 1.4, asmerya: 1.4, 'valquiria-fantasma': 1.4,   /* deuses (a Valquíria Fantasma faz o papel divino de Asmerya no TCG) */ goraka: 1.12, 'soraku-draven-boamek': 1.06, 'draven-boamek': 1.06 };
  function alturaDe(c, hs) {
    if (!c) return 1;
    let a = ALT_CARTA[c.id] || ALT_PERS[c.personagem] || 1;
    // sprites de A Origem já têm alturas diferentes entre si (quadros de 114 a 140 px): respeita essa proporção
    if (hs && hs.fonte === 'origem' && !ALT_CARTA[c.id]) a *= Math.max(.86, Math.min(1.08, hs.fh / 132));
    return Math.round(a * 100) / 100;
  }
  function corpoHTML(c, ficha) {
    const ar = (c && c.arte) || {}, hs = c && window.TCG_HOLO && window.TCG_HOLO[c.id];
    if (hs) {
      const larga = hs.fw / hs.fh > 1.1, m = (window.TCG_HOLO_MED || {})[hs.arquivo] || {};
      // desloca o quadro para os pés ficarem no centro da sombra (cx = centro dos pés na tira)
      const dx = Math.round((.5 - (m.cx == null ? .5 : m.cx)) * 1000) / 10;
      const base = `data-n="${hs.n}" data-fps="${hs.fps || 6}" style="--dx:${dx}%;aspect-ratio:${hs.fw}/${hs.fh};${larga ? 'width:100%;height:auto;' : ''}`;
      return { larga, alt: alturaDe(c, hs), html: `<div class="spr sombra" ${base}background-image:url('${esc(hs.arquivo)}');background-size:${hs.n * 100}% 100%"></div><div class="spr" ${base}${hs.filtro ? 'filter:' + esc(hs.filtro) + ' drop-shadow(0 0 1px #000);' : ''}background-image:url('${esc(hs.arquivo)}');background-size:${hs.n * 100}% 100%"></div>` };
    }
    if (ar.anim && ar.anim.arquivo) return { html: `<div class="spr" data-n="${ar.anim.n}" data-fps="${ar.anim.fps || 10}" style="width:100%;background-image:url('${esc(ar.anim.arquivo)}');background-size:${ar.anim.n * 100}% 100%"></div>` };
    if (!ficha && (ar.cena || ar.full)) return { html: `<div class="ret" style="--rar:${COR_RAR[c.raridade] || '#b9a27a'};background-image:url('${esc(ar.cena || ar.full)}')"></div>` };
    return { html: `<div class="ret ficha" style="background-image:url('assets/ui/emblema.webp')"></div>` };
  }

  // ---------- clima de cada cenário: luz, partículas, som de ambiente ----------
  // amb = arquivo em origem/assets/audio/amb (licenças do pacote de A Origem); part = partículas do fundo
  const CLIMA = {
    deserto: { luz: 'rgba(255,214,150,.95)', lx: '78%', part: 'areia', raios: 1, amb: 'vento_2' },
    valfendra_dia: { luz: 'rgba(255,236,190,.9)', part: 'folhas', raios: 1, amb: 'floresta_2' },
    floresta: { luz: 'rgba(220,255,190,.85)', part: 'folhas', raios: 1, amb: 'floresta_2' },
    ruinas: { luz: 'rgba(255,225,170,.8)', part: 'poeira', raios: 1, nevoa: 1, amb: 'vento_2' },
    masmorra: { luz: 'rgba(255,150,70,.95)', lx: '20%', ly: '30%', pisca: 1, part: 'poeira', amb: 'caverna_3' },
    caverna: { luz: 'rgba(140,200,255,.9)', ly: '40%', part: 'poeira', nevoa: 1, amb: 'caverna_3' },
    coliseu: { luz: 'rgba(255,220,160,.9)', part: 'poeira', raios: 1, amb: 'vento_2' },
    fortaleza: { luz: 'rgba(255,180,110,.85)', pisca: 1, part: 'brasas', amb: 'vento_2' },
    valfendra_noite: { luz: 'rgba(150,180,255,.85)', lx: '30%', part: 'vagalumes', nevoa: 1, amb: 'vento_2' },
    catedral: { luz: 'rgba(255,240,200,.9)', lx: '50%', part: 'poeira', raios: 1, amb: 'caverna_3' },
    penhascos: { luz: 'rgba(210,240,255,.85)', part: 'gotas', nevoa: 1, amb: 'agua_corrente' },
    subsolo: { luz: 'rgba(255,140,60,.9)', lx: '25%', ly: '35%', pisca: 1, part: 'poeira', amb: 'caverna_3' },
    int_templo: { luz: 'rgba(255,220,150,.9)', lx: '50%', pisca: 1, part: 'poeira', nevoa: 1, amb: 'vento_2' },
    acampamento: { luz: 'rgba(255,160,80,.95)', lx: '40%', ly: '55%', pisca: 1, part: 'brasas', amb: 'fogo' },
  };
  // Campo: o clima vem do texto da carta
  function climaDoCampo(c) {
    const t = ((c.nome || '') + ' ' + (c.efeito || '') + ' ' + (c.tags || []).join(' ')).toLowerCase();
    const cor = (c.arte && c.arte.aura) || '#ffd36b';
    if (/fogo|chama|brasa|forja|laborat|incend|vulc/.test(t)) return { luz: 'rgba(255,150,70,.95)', pisca: 1, part: 'brasas', amb: 'fogo' };
    if (/água|agua|cachoeira|rio|mar |chuva|maré/.test(t)) return { luz: 'rgba(170,220,255,.9)', part: 'gotas', nevoa: 1, amb: 'agua_corrente' };
    if (/floresta|bosque|selva|árvore|verde/.test(t)) return { luz: 'rgba(210,255,180,.85)', part: 'folhas', raios: 1, amb: 'floresta_2' };
    if (/deserto|areia|duna|sicári/.test(t)) return { luz: 'rgba(255,210,150,.95)', part: 'areia', raios: 1, amb: 'vento_2' };
    if (/sombr|trev|escur|submundo|cripta|catacumba|abismo|maldi|morte|fantasma|press/.test(t)) return { luz: 'rgba(150,110,220,.85)', part: 'cinzas', nevoa: 1, amb: 'caverna_3' };
    if (/névoa|nevoa|templo|silenc|véu|eco/.test(t)) return { luz: 'rgba(220,230,255,.85)', part: 'poeira', nevoa: 1, amb: 'vento_2' };
    if (/runa|arcan|portal|selo|ritual|mágic|magic/.test(t)) return { luz: cor, part: 'magia', cor, amb: 'caverna_3' };
    if (/sagrad|fé|luz|catedral|bênção|santu/.test(t)) return { luz: 'rgba(255,240,190,.95)', part: 'magia', cor: '#ffe9a0', raios: 1, amb: 'vento_2' };
    return { luz: cor, part: 'poeira', amb: 'vento_2' };
  }

  // ---------- animações de efeito de A Origem (origem/assets/fx/atlas.json) ----------
  const FX = { atlas: null, imgs: {}, pronto: null };
  function carregaFx() {
    if (!FX.pronto) FX.pronto = fetch('origem/assets/fx/atlas.json').then((r) => r.json()).then((a) => { FX.atlas = a; }).catch(() => { FX.atlas = {}; });
    return FX.pronto;
  }
  function imgFx(nome) {
    const a = FX.atlas && FX.atlas[nome]; if (!a) return null;
    let im = FX.imgs[a.file];
    if (!im) { im = new Image(); im.src = 'origem/' + a.file; FX.imgs[a.file] = im; }
    return im.complete && im.naturalWidth ? im : null;
  }
  // receitas por elemento: proj = projétil do lançador até o alvo; alvo = camadas no alvo
  const RECEITA = {
    fogo: { proj: 'fogo_bola', alvo: ['fogo_irrompe', 'explosao_fogo'], cor: ['#ffd27a', '#ff6a3c', '#ff3c1a'], som: 'especial_1' },
    gelo: { proj: 'gelo_lanca', alvo: ['gelo_estacas_grande', 'gelo_estacas'], cor: ['#dff6ff', '#8fd8ff'], som: 'vidro' },
    raio: { proj: 'raio_esfera', alvo: ['raio_impacto', 'raio_arco'], cor: ['#ffffff', '#bfe4ff', '#fff6a0'], som: 'especial_4', flash: 1 },
    sombra: { proj: 'sombra_dardo', alvo: ['sombra_espinhos', 'sombra_chama'], cor: ['#7a4cc8', '#2a1440', '#c08cff'], som: 'especial_6' },
    terra: { proj: 'pedra_espinho', alvo: ['terra_estacas', 'explosao_terra'], cor: ['#c9a06a', '#6a4a2a'], som: 'objetos_caindo' },
    vazio: { proj: 'void_cometa', alvo: ['buraco_negro_ciclo', 'void_explosao'], cor: ['#c08cff', '#3a1a6a', '#ffffff'], som: 'especial_7' },
    arcano: { proj: 'arcano_orbe', alvo: ['arcano_orbe_colapso', 'void_faisca_a'], cor: null, som: 'especial_2' },
    luz: { alvo: ['aura_corpo'], atras: 1, filtro: 'sepia(1) saturate(1.4) brightness(1.15)', cor: ['#fff6c8', '#ffe08a', '#ffffff'], som: 'aura', aliado: 1 },
    veneno: { proj: 'sombra_dardo', alvo: ['nuvem_negra'], filtro: 'hue-rotate(95deg) saturate(2)', cor: ['#9af06a', '#3a7a2a'], som: 'gota_3' },
    lamina: { proj: 'shuriken_espiral', alvo: ['punhal_sombra_diag'], cor: ['#ffffff', '#d8e4f0'], som: 'espada_2', corte: 1 },
    forca: { alvo: ['aura_ignicao'], atras: 1, cor: ['#ffb070', '#ff6a3c'], som: 'aura', aliado: 1 },
  };
  function elemento(c, cat) {
    const t = ((c && (c.nome + ' ' + (c.efeito || '') + ' ' + (c.tags || []).join(' ') + ' ' + (c.auras || []).join(' '))) || '').toLowerCase();
    if (/venen|tóxic|toxic/.test(t)) return 'veneno';
    if (/fogo|chama|brasa|incend|queim|ígne|igne|ardent|explos/.test(t)) return 'fogo';
    if (/gelo|neve|congel|frio|cristal/.test(t)) return 'gelo';
    if (/raio|trov|relâmp|relamp|elétric|eletric|tempest/.test(t)) return 'raio';
    if (/vazio|abismo|portal|buraco|void|submundo/.test(t)) return 'vazio';
    if (/sombr|trev|escurid|fantasma|alma|morte|maldi|ossos|espectr|névoa|nevoa/.test(t)) return 'sombra';
    if (/terra|rocha|pedra|montanh|terremot|forja|ferro|martel/.test(t)) return 'terra';
    if (/runa|arcan|selo|ritual|feiti|mágic|magic|origami|ilus/.test(t)) return 'arcano';
    if (/cura|recuper|luz|sagrad|bênç|benc|santi|fé |prote|escudo|resist|guard/.test(t)) return 'luz';
    if (/lâmina|lamina|espada|corte|katar|punhal|adaga|shuriken|flecha|lança|lanca|golpe|machado/.test(t)) return 'lamina';
    if (/\+\d|poder|fúria|furia|força|forca|frenesi/.test(t)) return 'forca';
    return cat === 'armadilha' ? 'sombra' : 'arcano';
  }
  // efeito que ajuda quem usou (vai nos aliados) ou que fere o oponente?
  function eAliado(c, el) {
    if (RECEITA[el] && RECEITA[el].aliado) return true;
    const t = ((c && c.efeito) || '').toLowerCase();
    if (/destr|dano|perde|-\d|anul|impede|inimig|oponente|ataca/.test(t)) return false;
    return /\+\d|ganha|recebe|recupera|cura|aliad|seu personagem|protege/.test(t);
  }
  const fxAtivos = [];
  // x, y em px do palco; opções: esc, glow (cor), filtro, de {x,y} (projétil), dur, flip
  function soltaFx(nome, x, y, o) {
    if (!FX.atlas || !FX.atlas[nome]) return 0;
    const a = FX.atlas[nome], n = a.frames.length, fps = a.fps || 12;
    const dur = (o && o.dur) || (n > 1 && !a.loop ? n / fps * 1000 : a.loop ? 900 : 650);
    fxAtivos.push(Object.assign({ nome, x, y, t0: performance.now(), dur, esc: 1 }, o || {}));
    imgFx(nome);
    return dur;
  }
  function desenhaFx(ctx, t, atras) {
    for (let i = fxAtivos.length - 1; i >= 0; i--) {
      const f = fxAtivos[i], a = FX.atlas[f.nome], im = imgFx(f.nome), k = (t - f.t0) / f.dur;
      if (!!f.atras !== !!atras) continue;
      if (k >= 1) { fxAtivos.splice(i, 1); continue; }
      if (!im || k < 0) continue;
      const n = a.frames.length, fps = a.fps || 12;
      let idx = n > 1 ? Math.floor((t - f.t0) * fps / 1000) : 0; idx = a.loop ? idx % n : Math.min(n - 1, idx);
      const fr = a.frames[idx];
      let x = f.x, y = f.y, s = f.esc, al = 1;
      if (f.de) { const e = k * k * (3 - 2 * k); x = f.de.x + (f.x - f.de.x) * e; y = f.de.y + (f.y - f.de.y) * e - Math.sin(k * Math.PI) * (f.arco || 0); }
      else if (n === 1) { s *= .6 + .55 * Math.min(1, k * 2.2); al = k < .55 ? 1 : 1 - (k - .55) / .45; }
      else if (k > .8) al = 1 - (k - .8) / .2;
      ctx.save();
      ctx.globalAlpha = Math.max(0, al);
      if (f.glow) { ctx.shadowColor = f.glow; ctx.shadowBlur = 14; }
      if (f.filtro) ctx.filter = f.filtro;
      if (f.add) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= f.add; }
      ctx.translate(x, y); ctx.scale(f.flip ? -s : s, s);
      ctx.drawImage(im, fr.x, fr.y, fr.w, fr.h, -fr.ax, -fr.ay, fr.w, fr.h);
      ctx.restore();
    }
  }

  // ---------- partículas do cenário (canvas de fundo) ----------
  const amb = { parts: [], tipo: null, cor: null };
  const QTD = { basico: 0, medio: 14, alto: 30, ultra: 56 };
  function novaParticula(W, H, tipo, inicio) {
    const r = Math.random;
    const p = { x: r() * W, y: inicio ? r() * H : (tipo === 'brasas' || tipo === 'magia' ? H + 6 : tipo === 'areia' ? r() * H : -6), f: r() * 6.28, v: .4 + r() * .8 };
    if (tipo === 'areia' && !inicio) p.x = -6;
    return p;
  }
  function desenhaAmb(ctx, W, H, dt) {
    const tipo = amb.tipo, alvo = tipo ? QTD[nivel()] || 0 : 0;
    while (amb.parts.length < alvo) amb.parts.push(novaParticula(W, H, tipo, true));
    if (amb.parts.length > alvo) amb.parts.length = alvo;
    const d = Math.min(3, dt / 16.7), sc = H / 240;
    for (const p of amb.parts) {
      p.f += .03 * d;
      switch (tipo) {
        case 'areia': p.x += (2.2 + p.v * 2) * d * sc; p.y += Math.sin(p.f) * .3 * d; ctx.fillStyle = 'rgba(235,205,150,.55)'; ctx.fillRect(p.x, p.y, 2 * sc, 1 * sc); break;
        case 'folhas': p.y += .5 * p.v * d * sc; p.x += Math.sin(p.f) * .9 * d; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.f); ctx.fillStyle = p.v > .8 ? 'rgba(150,190,80,.8)' : 'rgba(200,160,60,.75)'; ctx.fillRect(-2.5 * sc, -1 * sc, 5 * sc, 2 * sc); ctx.restore(); break;
        case 'brasas': p.y -= .7 * p.v * d * sc; p.x += Math.sin(p.f * 1.7) * .5 * d; ctx.fillStyle = `rgba(255,${140 + (p.v * 80) | 0},60,${.5 + .5 * Math.sin(p.f * 3) ** 2})`; ctx.fillRect(p.x, p.y, 2 * sc, 2 * sc); break;
        case 'magia': { p.y -= .45 * p.v * d * sc; p.x += Math.sin(p.f) * .4 * d; ctx.globalAlpha = .4 + .6 * Math.sin(p.f * 2) ** 2; ctx.fillStyle = amb.cor || '#ffe08a'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * sc, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; break; }
        case 'vagalumes': p.x += Math.cos(p.f * .7) * .5 * d; p.y += Math.sin(p.f) * .35 * d; ctx.globalAlpha = Math.max(0, Math.sin(p.f * 1.3)) * .9; ctx.fillStyle = '#e6ff8a'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.8 * sc, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; break;
        case 'gotas': p.y += 2.5 * p.v * d * sc; p.x -= .4 * d; ctx.fillStyle = 'rgba(200,230,255,.45)'; ctx.fillRect(p.x, p.y, 1 * sc, 5 * sc); break;
        case 'cinzas': p.y += .3 * p.v * d * sc; p.x += Math.sin(p.f) * .4 * d; ctx.fillStyle = 'rgba(40,24,60,.65)'; ctx.fillRect(p.x, p.y, 2 * sc, 2 * sc); break;
        default: p.y += Math.sin(p.f) * .15 * d; p.x += .15 * p.v * d; ctx.fillStyle = `rgba(255,240,210,${.15 + .25 * Math.sin(p.f) ** 2})`; ctx.fillRect(p.x, p.y, 1.5 * sc, 1.5 * sc);
      }
      if (p.x < -10 || p.x > W + 10 || p.y < -10 || p.y > H + 10) Object.assign(p, novaParticula(W, H, tipo, false));
    }
  }

  // ---------- som de ambiente (laço, baixinho, só com a cena na tela) ----------
  const ambSom = { a: null, arq: null };
  function volAmb() { const c = window.TCGSom && window.TCGSom.cfg; if (!c || !c.efeitosOn) return 0; return Math.min(1, (c.geral || 0) * (c.efeitos || 0) * .32); }
  function tocaAmb(arq) {
    if (ambSom.arq === arq && ambSom.a) { if (ambSom.a.paused) ambSom.a.play().catch(() => {}); return; }
    paraAmb();
    if (!arq) return;
    const a = new Audio('origem/assets/audio/amb/' + arq + '.mp3'); a.loop = true; a.volume = 0;
    Object.assign(ambSom, { a, arq });
    a.play().catch(() => {});
  }
  function paraAmb() { if (ambSom.a) { ambSom.a.pause(); ambSom.a.src = ''; } ambSom.a = null; ambSom.arq = null; }
  function ajustaAmb(visivel) {
    const a = ambSom.a; if (!a) return;
    const alvo = visivel && !document.hidden && ligado() ? volAmb() : 0;
    a.volume = Math.max(0, Math.min(1, a.volume + (alvo - a.volume) * .04));
    if (alvo > 0 && a.paused) a.play().catch(() => {});
    if (alvo === 0 && a.volume < .005 && !a.paused) a.pause();
  }

  // ---------- o palco ----------
  // posições (em % do palco) dos 3 espaços de personagem de cada lado; o do meio fica um pouco atrás
  const POS = [{ x: 25, y: 19 }, { x: 13, y: 26, tras: 1 }, { x: 1, y: 17 }];   // trás só um pouco acima: fica no piso, não em cima de bancos/móveis do fundo
  // com os generais no palco, as cartas começam depois da coluna deles (P.gen, em %) e se apertam (P.genK) para não passar do meio
  const xDe = (pos, larga) => { const m = P.gen || 0, k = P.genK || 1; return Math.max(m, m + pos.x * k - (larga ? 12 * k : 0)); };   // figura larga (dragão) não invade o outro lado
  function mede() {
    if (!P.el || !P.av || !(P.av.e || P.av.d)) { P.gen = 0; P.genK = 1; return; }
    const W = P.el.clientWidth || 1, H = P.el.clientHeight || 1;
    const gen = H * .46 * (288 / 566) / W * 100 + 2.2;      // largura do general + estandarte
    const fig = H * .46 * .75 / W * 100;                    // largura de uma figura de carta
    P.gen = gen; P.genK = Math.max(.35, Math.min(1, (49 - gen - fig) / 25));
  }
  function reposiciona() {
    mede();
    for (const f of P.figs.values()) {
      const pos = POS[f.i] || POS[0];
      f.el.style[f.lado === 'e' ? 'left' : 'right'] = xDe(pos, f.el.classList.contains('larga')) + '%';
    }
  }
  window.addEventListener('resize', () => { if (P.el && P.el.isConnected) reposiciona(); });
  const P = { el: null, J: null, figs: new Map(), primeira: true, cena: null, campoId: null, zonaAlvo: undefined, mesa: null };
  function monta(J) {
    if (P.el && P.J === J) return P.el;
    if (P.el) P.el.remove();
    const el = document.createElement('div');
    el.className = 'pl'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="pl-bg"></div><div class="pl-chao"></div><canvas class="pl-cv fundo"></canvas><div class="pl-nevoa"></div><div class="pl-raios"></div><div class="pl-luz"></div>
      <div class="pl-vinheta"></div><div class="pl-rot"></div><div class="pl-figs"></div><canvas class="pl-cv frente"></canvas>
      <div class="pl-pe eu"><b></b><span><i></i></span><em></em></div><div class="pl-pe op"><b></b><span><i></i></span><em></em></div>`;
    Object.assign(P, { el, J, figs: new Map(), primeira: true, cena: null, campoId: null, zonaAlvo: undefined, av: {}, gen: 0, genK: 1 });
    fxAtivos.length = 0;
    poeAvatares(J);
    const a = arenaDe(J);
    aplicaCena({ id: a.id, nome: a.nome, img: a.img, clima: CLIMA[a.id] || {} }, false);
    carregaFx();
    anima_quadros();
    return el;
  }
  // personagem de cada jogador no palco: o seu (conta logada) e, no PvP, o do oponente. Contra a IA só o seu.
  async function poeAvatares(J) {
    const A = window.Avatar; if (!A || !A.meuPersonagem) return;
    const eu = J.humano, pers = {};
    try {
      const ids = J.remoto && J.remoto.jogadores;
      // contra a IA online o servidor guarda a mesma conta nos dois lados: o general dela é sorteado, nunca a cópia do jogador
      const pvp = ids && ids[0] && ids[1] && ids[0] !== ids[1] && !J.remoto.contraIA;
      if (pvp) { const r = await A.personagensDe(ids); pers.e = r[ids[eu]]; pers.d = r[ids[1 - eu]]; }
      else { pers.e = (await A.meuPersonagem()) || A.normalizar(A.PADRAO.m); pers.d = iaPersonagem(J, A); }   // sem conta: o andarilho padrão
    } catch (e) { return; }
    if (P.J !== J || !P.el) return;
    for (const lado of ['e', 'd']) {
      if (!pers[lado] || P.av[lado]) continue;
      const d = document.createElement('div'); d.className = 'pl-av ' + lado;
      d.innerHTML = '<i class="pl-av-band"></i><div class="pl-av-c"><span class="pl-av-coroa">♛</span><canvas width="288" height="566"></canvas></div>';
      P.el.querySelector('.pl-figs').append(d);
      A.desenhar(d.querySelector('canvas'), pers[lado], A.CORPO);
      P.av[lado] = d;
      reposiciona();
      const L = J.S && J.S.j && J.S.j[lado === 'e' ? eu : 1 - eu];
      if (L && L.pe <= 0) d.classList.add('caido');
      if (!basico()) anima(d, [{ opacity: 0, transform: 'translateY(4%)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'ease-out' });
    }
  }
  // general da IA: sorteado a cada partida (pedido do autor: "sempre aleatório"), com qualquer peça do catálogo e cores
  // nas peças tingíveis; guardado na partida para não trocar a cada redesenho
  const CORES_IA = ['#2b2b2b', '#6b4a2b', '#a8743e', '#d9b46a', '#e9e9e9', '#b8312f', '#e07a2e', '#3f7a3a', '#2f5fa8', '#6a3fa0', '#d64f8f'];
  function iaPersonagem(J, A) {
    if (J._generalIA) return J._generalIA;
    const sorteia = (l) => l[Math.floor(Math.random() * l.length)];
    const sexo = sorteia(['m', 'f'].filter((s) => Object.values(A.itens).some((i) => i.slot === 'pele' && i.sexo === s)));
    const de = (slot) => Object.keys(A.itens).filter((id) => A.itens[id].slot === slot && A.itens[id].sexo === sexo);
    if (!sexo || !de('pele').length) return null;
    // vitrine: cabelo e roupa sempre premium, pela dificuldade (pedido do autor): Fácil = raras, Normal = especiais, Expert = lendárias.
    // sorteia entre as peças daquela raridade; se o sexo não tiver nenhuma, desce para a raridade abaixo
    const ESCADA = ['lendaria', 'especial', 'rara', 'incomum'];
    const topo = { facil: 'rara', normal: 'especial', expert: 'lendaria' }[J.dif] || 'especial';
    const premium = (slot) => {
      for (const r of ESCADA.slice(ESCADA.indexOf(topo))) { const l = de(slot).filter((id) => !A.itens[id].gratis && A.itens[id].raridade === r); if (l.length) return l; }
      const l = de(slot).filter((id) => !A.itens[id].gratis); return l.length ? l : de(slot);
    };
    const p = { sexo, pele: sorteia(de('pele')), cabelo: sorteia(premium('cabelo')), roupa: sorteia(premium('roupa')) };
    // elmo/máscara da mesma raridade em metade das partidas (assim o cabelo premium também aparece)
    if (de('cabeca').some((id) => !A.itens[id].gratis) && Math.random() < .5) p.cabeca = sorteia(premium('cabeca'));
    for (const k of ['cabelo', 'roupa']) if (A.itens[p[k]] && A.itens[p[k]].tingivel && Math.random() < .6) p['cor_' + k] = sorteia(CORES_IA);
    return (J._generalIA = A.normalizar(p));   // normalizar mantém as cores das peças escolhidas
  }
  // alvo dos PE de um lado: o personagem do jogador, se houver; senão a barra
  const alvoPE = (lado) => (P.av && P.av[lado] && P.av[lado].isConnected ? P.av[lado] : P.el.querySelector('.pl-pe.' + (lado === 'e' ? 'eu' : 'op')));
  // reação do personagem ao levar dano: recua, pisca em vermelho
  function ferido(el, lado) {
    const c = el.querySelector('.pl-av-c') || el, s = lado === 'e' ? -1 : 1;
    return anima(c, [{ transform: 'none', filter: 'none' }, { transform: `translateX(${s * 9}%) rotate(${s * 7}deg)`, filter: 'brightness(1.6) sepia(1) saturate(6) hue-rotate(-40deg)', offset: .2 },
      { transform: `translateX(${s * 4}%) rotate(${s * 3}deg)`, filter: 'brightness(1.1) sepia(.5) saturate(3) hue-rotate(-40deg)', offset: .55 }, { transform: 'none', filter: 'none' }], { duration: basico() ? 320 : 620, easing: 'ease-out' });
  }
  // troca o cenário (arena ou Campo); com animação = clarão + troca suave
  function aplicaCena(cena, animado) {
    if (!P.el) return;
    const bgs = P.el.querySelectorAll('.pl-bg'), velho = bgs[bgs.length - 1], novo = document.createElement('div');
    novo.className = 'pl-bg' + (cena.campo ? ' campo' : ''); novo.style.backgroundImage = `url('${cena.img}')`;
    velho.after(novo);
    // chão da pintura alinhado aos pés; sem chão visível, cada figura ganha uma plataforma de pedra
    const CH = window.CenarioVivo ? window.CenarioVivo.chao(cena, P.el.clientWidth * 1.08, P.el.clientHeight * 1.08) : { pos: null, base: null };
    if (CH.pos != null) novo.style.backgroundPosition = 'center ' + CH.pos + '%';
    P.el.classList.toggle('pl-base', !!CH.base); P.el.dataset.base = CH.base || '';
    // cenário vivo (WebGL): água, folhas, fogo, céu, fumaça; sem ele fica a imagem parada
    const vAntigo = P.vivo;
    P.vivo = window.CenarioVivo ? window.CenarioVivo.cria(novo, cena, nivel()) : null;
    const tira = () => { velho.remove(); if (vAntigo && window.CenarioVivo) window.CenarioVivo.solta(vAntigo); };
    if (animado && novo.animate) {
      novo.animate([{ opacity: 0, filter: 'brightness(2.2) blur(3px)' }, { opacity: 1, filter: 'brightness(1) blur(0)' }], { duration: basico() ? 300 : 1100, easing: 'ease-out' }).finished.catch(() => {}).then(tira);
    } else tira();
    const cl = cena.clima || {};
    const luz = P.el.querySelector('.pl-luz');
    luz.style.setProperty('--lc', cl.luz || 'rgba(255,230,170,.85)'); luz.style.setProperty('--lx', cl.lx || '70%'); luz.style.setProperty('--ly', cl.ly || '8%');
    luz.classList.toggle('pisca', !!cl.pisca);
    P.el.querySelector('.pl-raios').style.display = cl.raios ? '' : 'none';
    P.el.querySelector('.pl-nevoa').style.display = cl.nevoa ? '' : 'none';
    P.el.style.setProperty('--rimc', cl.luz ? cl.luz.replace(/[\d.]+\)$/, '.4)') : 'rgba(255,220,150,.35)');
    const rot = P.el.querySelector('.pl-rot');
    rot.textContent = cena.campo ? '🜂 Campo: ' + cena.nome : '⛰ ' + cena.nome; rot.classList.toggle('campo', !!cena.campo);
    if (amb.tipo !== cl.part) amb.parts.length = 0;
    amb.tipo = cl.part || 'poeira'; amb.cor = cl.cor || null;
    P.cena = cena;
    if (P.mesa) P.mesa.style.setProperty('--arena', `url('${cena.img}')`);
    tocaAmb(cl.amb);
  }
  function cenaDoCampo(c) {
    const ar = c.arte || {};
    // palco próprio 16:9 do Campo (data/palcos-campo.js); sem ele usa a arte da carta
    const palco = (window.TCG_PALCO_CAMPO || {})[c.id];
    return { id: 'campo:' + c.id, nome: c.nome, img: palco || ar.cena || ar.full, palco: !!palco, campo: true, clima: climaDoCampo(c) };
  }
  // qual Campo deve estar no cenário agora (o mais recente que ainda está ativo)
  function campoAtivo(S) {
    const z = (S.j || []).map((L) => L && L.zona).filter(Boolean);
    if (!z.length) return null;
    const vivo = z.find((x) => x.id === P.campoId);
    return vivo ? vivo.id : z[z.length - 1].id;
  }
  function confereCampo(animado) {
    if (P.zonaAlvo === undefined || P.zonaAlvo === P.campoId) return;
    P.campoId = P.zonaAlvo;
    const c = P.campoId && DB.carta[P.campoId];
    if (c && (c.arte || {}).cena) aplicaCena(cenaDoCampo(c), animado);
    else { const a = arenaDe(P.J); aplicaCena({ id: a.id, nome: a.nome, img: a.img, clima: CLIMA[a.id] || {} }, animado); }
  }

  function figPorNome(nome, lado) {
    let achou = null;
    for (const f of P.figs.values()) if (f.lado === lado && f.nome === nome && !f.morto) { if (!f.sai) return f; achou = achou || f; }
    return achou;
  }
  function novaFig(c, nome, lado, i, ficha) {
    const corpo = corpoHTML(c, ficha), pos = POS[i] || POS[0];
    const el = document.createElement('div');
    el.className = `pl-fig ${lado}${pos.tras ? ' tras' : ''}${corpo.larga ? ' larga' : ''}`;
    if (corpo.alt && corpo.alt !== 1) el.style.setProperty('--alt', corpo.alt);
    el.style[lado === 'e' ? 'left' : 'right'] = xDe(pos, corpo.larga) + '%'; el.style.bottom = pos.y + '%'; el.style.zIndex = pos.tras ? 1 : 2;
    el.innerHTML = `<div class="pl-corpo">${corpo.html}</div>`;
    P.el.querySelector('.pl-figs').append(el);
    return { el, nome, lado, carta: c };
  }
  // espelha o estado: quem está em campo, PE, de quem é a vez e o Campo ativo
  function sincroniza(J) {
    const S = J.S, eu = J.humano, vivos = new Set();
    reposiciona();
    [eu, 1 - eu].forEach((p) => {
      const L = S.j[p], lado = p === eu ? 'e' : 'd';
      // lugar na cena (só visual): o maior em campo vai para o espaço de trás, os menores na frente,
      // para ninguém ficar escondido atrás de um dragão ou de uma entidade gigante
      const ocup = (L.campo || []).map((u, i) => u && { i, a: u.token ? 1 : (alturaDe(DB.carta[u.id], window.TCG_HOLO && window.TCG_HOLO[u.id]) * ((window.TCG_HOLO && window.TCG_HOLO[u.id] && window.TCG_HOLO[u.id].fw / window.TCG_HOLO[u.id].fh > 1.1) ? 1.3 : 1)) }).filter(Boolean);
      const lugar = {};
      if (ocup.length >= 2) {
        const maior = ocup.reduce((m, o) => (o.a > m.a ? o : m), ocup[0]);
        lugar[maior.i] = 1;
        const frente = [0, 2]; ocup.filter((o) => o !== maior).forEach((o, n) => { lugar[o.i] = frente[n]; });
      } else ocup.forEach((o) => { lugar[o.i] = 0; });
      (L.campo || []).forEach((u, iCampo) => {
        if (!u) return;
        const i = lugar[iCampo] != null ? lugar[iCampo] : iCampo;
        const k = lado + ':' + u.uid; vivos.add(k);
        let f = P.figs.get(k);
        const c = u.token ? null : DB.carta[u.id], nome = u.token ? u.token.nome : titulo(c);
        if (!f) {
          f = novaFig(c, nome, lado, i, !!u.token); P.figs.set(k, f);
          if (!P.primeira && ligado()) entra(f);
        } else if (f.i !== i) { const pos = POS[i] || POS[0]; f.el.style.zIndex = pos.tras ? 1 : 2; f.el.style[lado === 'e' ? 'left' : 'right'] = xDe(pos, f.el.classList.contains('larga')) + '%'; f.el.style.bottom = pos.y + '%'; f.el.classList.toggle('tras', !!pos.tras); }
        f.i = i; f.sai = false;
      });
      const box = P.el.querySelector('.pl-pe.' + (lado === 'e' ? 'eu' : 'op')), pct = Math.max(0, 100 * L.pe / L.peMax);
      box.querySelector('b').textContent = L.nome || (lado === 'e' ? 'Você' : 'Oponente');
      box.querySelector('em').textContent = `${Math.max(0, L.pe)} / ${L.peMax} PE`;
      box.querySelector('i').style.width = pct + '%';
      box.classList.toggle('baixo', pct <= 30); box.classList.toggle('davez', S.vez === p && !S.fim);
      const av = P.av && P.av[lado];
      if (av && !(tocando || fila.length)) av.classList.toggle('caido', L.pe <= 0);   // com cena na fila, cai depois do golpe
    });
    // quem saiu do campo: espera a cena do ataque (que mostra a destruição); se não houver cena, some sozinho
    for (const [k, f] of P.figs) if (!vivos.has(k) && !f.sai) { f.sai = true; f.k = k; }
    P.zonaAlvo = campoAtivo(S);
    if (P.primeira) confereCampo(false);        // partida já em andamento: entra direto no cenário do Campo
    P.primeira = false;
    setTimeout(limpaSaidas, 60);
  }
  function limpaSaidas() {
    if (tocando || fila.length) return;
    for (const [k, f] of P.figs) if (f.sai) { P.figs.delete(k); some(f.el); }
    confereCampo(true);                         // Campo que saiu (ou entrou sem cena): ajusta o cenário
  }
  function some(el) {
    if (!el.isConnected || !el.animate) { el.remove(); return; }
    el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(6%)' }], { duration: 450, fill: 'forwards' }).finished.catch(() => {}).then(() => el.remove());
  }
  function entra(f) {
    const r = f.carta && f.carta.raridade || 'C';
    anima(f.el, [{ opacity: 0, filter: 'brightness(3)', transform: 'scale(.7)' }, { opacity: 1, filter: 'brightness(1.6)', transform: 'scale(1.06)' }, { opacity: 1, filter: 'brightness(1)', transform: 'scale(1)' }], { duration: basico() ? 260 : 620, easing: 'ease-out' });
    if (!basico()) {
      const p = ponto(f.el, 'pes');
      soltaFx('aura_corpo', p.x, p.y, { esc: escFx() * .95, dur: 700, add: .8, atras: 1, glow: COR_RAR[r] || '#ffd36b', filtro: 'sepia(1) saturate(1.3) brightness(1.1)' });
      if (E()) E().brilhoRaridade(f.el, r);
    }
    if (/^(UL|UR|U)$/.test(r)) som('sfx/aura', .6);
  }
  // um único laço: quadros dos sprites, partículas do cenário, efeitos e o som de ambiente
  let laco = false, tAnt = 0;
  function anima_quadros() {
    if (laco) return; laco = true;
    (function q(t) {
      if (!P.el) { laco = false; paraAmb(); return; }
      const dt = tAnt ? t - tAnt : 16; tAnt = t;
      const vis = P.el.isConnected && !P.el.classList.contains('desligado');
      if (vis) {
        for (const s of P.el.querySelectorAll('.spr')) { const n = +s.dataset.n || 1; if (n > 1) s.style.backgroundPositionX = (Math.floor(t * (+s.dataset.fps || 10) / 1000) % n) / (n - 1) * 100 + '%'; }
        const W = P.el.clientWidth, H = P.el.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
        const CV = window.CenarioVivo;
        if (CV && P.vivo) CV.desenha(P.vivo, t);
        for (const cv of P.el.querySelectorAll('.pl-cv')) {
          if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
          const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.imageSmoothingEnabled = false;
          if (cv.classList.contains('fundo')) { if (CV && P.vivo) CV.desenhaFumaca(P.vivo, ctx, W, H, dt); desenhaAmb(ctx, W, H, dt); if (FX.atlas) desenhaFx(ctx, performance.now(), true); } else if (FX.atlas) desenhaFx(ctx, performance.now(), false);
        }
      }
      ajustaAmb(vis && /duelo|pvp|x1|online|guerra|treino/.test(location.hash));
      requestAnimationFrame(q);
    })(0);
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
  // agrupa: cada ataque + o que aconteceu com ele; técnicas, armadilhas, campos e equipamentos viram cenas próprias
  function cenas(linhas) {
    const out = [];
    for (let i = 0; i < linhas.length; i++) {
      const l = linhas[i], prox = linhas[i + 1];
      if (l.tipo === 'tecnica') {
        const m = /^(.+?) usa (.+)\.$/.exec(l.txt);
        if (m) { out.push({ tipo: 'tecnica', quem: m[1], carta: m[2], anulada: !!(linhas.slice(i + 1, i + 4).find((x) => x.txt === 'A técnica foi anulada.')) }); continue; }
      }
      if (l.tipo === 'reacao') {
        const m = /^(.+?) ativa (.+)!$/.exec(l.txt);
        if (m) { out.push({ tipo: 'armadilha', quem: m[1], carta: m[2] }); continue; }
        out.push({ tipo: 'aviso', txt: l.txt }); continue;
      }
      if (l.tipo === 'campo') {
        const m = /^(.+?) ativa o Campo (.+)\.$/.exec(l.txt);
        if (m) { out.push({ tipo: 'campo', quem: m[1], carta: m[2] }); continue; }
      }
      if (l.tipo === 'equipa') {
        const m = /^(.+?) equipa (.+?) em (.+)\.$/.exec(l.txt);
        if (m) { out.push({ tipo: 'equipa', quem: m[1], carta: m[2], alvo: m[3] }); continue; }
      }
      if (l.tipo !== 'ataque') { void prox; continue; }
      const m = /^(.+?) ataca (.+?)\.$/.exec(l.txt); if (!m) continue;
      const c = { tipo: 'ataque', at: m[1], alvo: m[2] === 'diretamente' ? null : m[2], res: 'nada' };
      for (let j = i + 1; j < linhas.length && linhas[j].tipo !== 'ataque' && linhas[j].tipo !== 'turno'; j++) {
        const x = linhas[j];
        if (x.txt === 'O ataque foi anulado.') { c.res = 'anulado'; break; }
        if (/^Ataque bloqueado/.test(x.txt)) { c.res = 'bloqueado'; break; }
        if (x.tipo === 'destruido' && c.alvo && x.txt.startsWith(c.alvo + ' foi destruído')) { c.res = 'destruido'; break; }
        const d = /^(.+?) sofre (\d+) de dano direto/.exec(x.txt); if (d && !c.alvo) { c.res = 'dano'; c.n = +d[2]; c.vitima = d[1]; break; }
      }
      out.push(c);
    }
    return out;
  }

  // ---------- fila de cenas ----------
  const fila = []; let tocando = false;
  function enfileira(J, lista) {
    for (const c of lista) { if (fila.length >= 8) fila.shift(); fila.push({ J, c, vez: J.S.vez, eu: J.humano }); }
    if (!tocando) proxima();
  }
  async function proxima() {
    const it = fila.shift();
    if (!it) { tocando = false; limpaSaidas(); return; }
    tocando = true;
    try {
      if (P.el && P.el.isConnected && ligado()) {
        await carregaFx();
        const t = it.c.tipo;
        if (t === 'ataque') await ataque(it);
        else if (t === 'tecnica' || t === 'armadilha') await tecnica(it);
        else if (t === 'campo') await campo(it);
        else if (t === 'equipa') await equipa(it);
        else if (t === 'aviso') await aviso(it.c.txt);
      }
    } catch (e) { console.warn('cena de batalha:', e); }
    proxima();
  }
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const anima = (el, k, o) => (el && el.animate ? el.animate(k, o).finished.catch(() => {}) : Promise.resolve());
  const escFx = () => (P.el ? Math.max(.55, P.el.clientHeight / 270) : .8);
  // ponto de um elemento em px do palco ('pes' = base, senão o centro)
  function ponto(el, onde) {
    const r = P.el.getBoundingClientRect(), b = el.getBoundingClientRect();
    return { x: b.left - r.left + b.width / 2, y: onde === 'pes' ? b.bottom - r.top - b.height * .04 : b.top - r.top + b.height / 2, h: b.height };
  }
  // de que lado está quem jogou: compara o nome do jogador no histórico; sem bater, usa a vez
  function ladoDe(J, quem, vez) {
    const S = J.S, eu = J.humano;
    if (S.j[eu] && S.j[eu].nome === quem && S.j[1 - eu].nome !== quem) return 'e';
    if (S.j[1 - eu] && S.j[1 - eu].nome === quem && S.j[eu].nome !== quem) return 'd';
    return vez === eu ? 'e' : 'd';
  }
  function figsDoLado(lado) { const l = []; for (const f of P.figs.values()) if (f.lado === lado && !f.morto && !f.sai && f.el.isConnected) l.push(f); return l; }
  function flash(cor, ms) {
    if (basico()) return Promise.resolve();
    const d = document.createElement('div'); d.className = 'pl-flash'; if (cor) d.style.background = cor; P.el.append(d);
    return anima(d, [{ opacity: .85 }, { opacity: 0 }], { duration: ms || 260 }).then(() => d.remove());
  }

  async function aviso(txt) {
    const a = document.createElement('div'); a.className = 'pl-aviso'; a.textContent = txt; P.el.append(a);
    await anima(a, [{ opacity: 0, transform: 'translate(-50%,-8px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 200, fill: 'forwards' });
    await espera(basico() ? 500 : 900);
    await anima(a, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    a.remove();
  }
  // faixa com a ilustração da carta entrando pelo lado de quem jogou
  async function cutin(c, lado, selo, cor) {
    const d = document.createElement('div'); d.className = 'pl-cut ' + lado; d.style.setProperty('--au', cor);
    d.innerHTML = `<i style="background-image:url('${esc((c.arte || {}).cena || (c.arte || {}).full || '')}')"></i>${selo ? `<s>${esc(selo)}</s>` : ''}<b>${esc(c.nome)}</b>`;
    P.el.append(d);
    const de = lado === 'e' ? '-110%' : '110%', B = basico();
    await anima(d, [{ transform: `skewY(-4deg) translateX(${de})`, opacity: .6 }, { transform: 'skewY(-4deg) translateX(0)', opacity: 1 }], { duration: B ? 160 : 260, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    const i = d.querySelector('i');
    anima(i, [{ transform: 'skewY(4deg) scale(1.12) translateX(' + (lado === 'e' ? '-3%' : '3%') + ')' }, { transform: 'skewY(4deg) scale(1.02) translateX(0)' }], { duration: B ? 500 : 900, fill: 'forwards' });
    await espera(B ? 420 : 760);
    await anima(d, [{ transform: 'skewY(-4deg) translateX(0)', opacity: 1 }, { transform: `skewY(-4deg) translateX(${lado === 'e' ? '110%' : '-110%'})`, opacity: 0 }], { duration: B ? 140 : 220, easing: 'ease-in', fill: 'forwards' });
    d.remove();
  }
  async function tecnica({ J, c, vez }) {
    const carta = acha(c.carta, J.S); if (!carta) return aviso(`${c.quem} usa ${c.carta}.`);
    const lado = ladoDe(J, c.quem, vez), outro = lado === 'e' ? 'd' : 'e', B = basico();
    const cor = (carta.arte && carta.arte.aura) || (c.tipo === 'armadilha' ? '#ff5a3c' : '#ffd36b');
    const el = elemento(carta, carta.categoria), R = RECEITA[el] || RECEITA.arcano;
    som(c.tipo === 'armadilha' ? 'sfx/portao_grade_1' : 'sfx/swoosh_4', .6);
    const selo = c.tipo === 'armadilha' ? (carta.categoria === 'interrupcao' ? 'INTERRUPÇÃO' : 'ARMADILHA!') : ({ ritual: 'RITUAL', runa: 'RUNA', maldicao: 'MALDIÇÃO', item: 'ITEM', acao: 'AÇÃO' }[carta.categoria] || 'TÉCNICA');
    await cutin(carta, lado, selo, cor);
    if (c.anulada) {
      const fs = figsDoLado(lado), alvo = fs[0] ? fs[0].el : alvoPE(lado);
      const s = document.createElement('div'); s.className = 'pl-escudo'; alvo.append(s); som('sfx/vidro', .7);
      await anima(s, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.05)' }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 600 });
      s.remove(); return aviso('Anulada!');
    }
    // alvos: aliados (bênçãos, força) ou o lado inimigo (dano, maldição, armadilha)
    const amigo = eAliado(carta, el), ladoAlvo = amigo ? lado : outro;
    let alvos = figsDoLado(ladoAlvo).map((f) => f.el);
    if (!alvos.length) alvos = [alvoPE(ladoAlvo)];
    if (!amigo) alvos = alvos.slice(0, B ? 1 : 3);
    const src = figsDoLado(lado)[0], s0 = src ? ponto(src.el) : { x: lado === 'e' ? P.el.clientWidth * .18 : P.el.clientWidth * .82, y: P.el.clientHeight * .55 };
    const k = escFx(), glow = R.cor ? null : cor, cores = R.cor || [cor, '#ffffff'];
    som('sfx/' + (R.som || 'especial_2'), .8);
    let longo = 0;
    alvos.forEach((a, n) => {
      const pc = ponto(a), pp = ponto(a, 'pes'), atraso = n * 140;
      setTimeout(() => {
        let ate = 0;
        if (R.proj && !amigo) ate = soltaFx(R.proj, pc.x, pc.y, { de: s0, esc: k * 1.1, dur: B ? 260 : 420, arco: 18, flip: lado === 'd', glow, filtro: R.filtro });
        setTimeout(() => {
          (R.alvo || []).forEach((nm, j) => {
            const anc = FX.atlas[nm] && FX.atlas[nm].anchor, p = anc === 'chao' || anc === 'pes' ? pp : pc;
            setTimeout(() => soltaFx(nm, p.x, p.y, { esc: k * (j ? .9 : 1.05), glow, filtro: R.filtro, add: amigo ? .8 : 0, atras: !!R.atras }), j * 160);
          });
          if (!B && E()) { const r = P.el.getBoundingClientRect(); E().emite(r.left + pc.x, r.top + pc.y, { n: 22, cor: cores, vel: 3.5, g: amigo ? -.03 : .05, dura: 50, sobe: amigo ? .7 : 0 }); }
          if (R.corte) a.animate && a.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.5)' }, { filter: 'brightness(1)' }], { duration: 260 });
          if (!amigo && a.classList.contains('pl-fig')) anima(a, [{ transform: 'translateX(0)' }, { transform: `translateX(${lado === 'e' ? 8 : -8}px)` }, { transform: 'translateX(0)' }], { duration: 260 });
          if (amigo && a.classList.contains('pl-fig')) anima(a, [{ filter: 'brightness(1)' }, { filter: `brightness(1.7) drop-shadow(0 0 8px ${cor})` }, { filter: 'brightness(1)' }], { duration: 900 });
        }, ate);
      }, atraso);
      longo = Math.max(longo, atraso + (B ? 260 : 420) + 700);
    });
    if (R.flash) setTimeout(() => flash('#e8f4ff', 220), B ? 200 : 380);
    if (!amigo && E()) setTimeout(() => E().tremer(P.el, el === 'raio' || el === 'fogo' || el === 'terra' ? 7 : 4), B ? 260 : 460);
    await espera(longo);
  }
  async function campo({ J, c }) {
    const carta = acha(c.carta, J.S);
    if (!carta || !(carta.arte || {}).cena) return aviso(`Campo: ${c.carta}`);
    som('sfx/especial_5', .8);
    await cutin(carta, ladoDe(J, c.quem, J.S.vez), 'CAMPO', (carta.arte && carta.arte.aura) || '#8fe0a0');
    await flash('#fff', basico() ? 200 : 420);
    P.campoId = carta.id; aplicaCena(cenaDoCampo(carta), true);
    if (E()) E().tremer(P.el, 5);
    await espera(basico() ? 300 : 800);
  }
  async function equipa({ J, c, vez }) {
    const lado = ladoDe(J, c.quem, vez), f = figPorNome(c.alvo, lado), carta = acha(c.carta, J.S);
    if (!f) return;
    som('sfx/forja_1', .7);
    const p = ponto(f.el, 'pes'), cor = (carta && carta.arte && carta.arte.aura) || '#ffd36b';
    soltaFx('aura_ignicao', p.x, p.y, { esc: escFx() * .9, add: .8, atras: 1, glow: cor, filtro: 'sepia(.6) saturate(1.4)' });
    await anima(f.el, [{ filter: 'brightness(1)' }, { filter: `brightness(1.8) drop-shadow(0 0 10px ${cor})` }, { filter: 'brightness(1)' }], { duration: 700 });
  }
  const centro = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };

  async function ataque({ J, c, vez, eu }) {
    const S = J.S, B = basico(), T = B ? .55 : 1;
    // de que lado está quem ataca: a vez guardada na fila pode já ter mudado (a cena toca depois do turno da IA),
    // então decide pelo que o histórico diz: quem sofreu o dano direto, de que lado está o alvo ou o próprio atacante
    let ladoAt = null;
    const nomeJ = (lado) => (S.j[lado === 'e' ? eu : 1 - eu] || {}).nome;
    if (c.vitima && nomeJ('e') !== nomeJ('d')) { if (c.vitima === nomeJ('e')) ladoAt = 'd'; else if (c.vitima === nomeJ('d')) ladoAt = 'e'; }
    if (!ladoAt && c.alvo) { const ae = figPorNome(c.alvo, 'e'), ad = figPorNome(c.alvo, 'd'); if (ae && !ad) ladoAt = 'd'; else if (ad && !ae) ladoAt = 'e'; }
    if (!ladoAt) { const fe = figPorNome(c.at, 'e'), fdd = figPorNome(c.at, 'd'); if (fe && !fdd) ladoAt = 'e'; else if (fdd && !fe) ladoAt = 'd'; }
    if (!ladoAt) ladoAt = vez === eu ? 'e' : 'd';
    const ladoDef = ladoAt === 'e' ? 'd' : 'e';
    // atacante: o do palco; se já saiu do campo (morreu no contra-ataque), um temporário
    let fa = figPorNome(c.at, ladoAt), tempA = false;
    if (!fa) { fa = novaFig(acha(c.at, S), c.at, ladoAt, 0); tempA = true; }
    let fd = null, tempD = false;
    if (c.alvo) { fd = figPorNome(c.alvo, ladoDef); if (!fd) { fd = novaFig(acha(c.alvo, S), c.alvo, ladoDef, 0); tempD = true; } }
    const alvoEl = fd ? fd.el : alvoPE(ladoDef), noAvatar = !fd && alvoEl.classList.contains('pl-av');
    const a0 = centro(fa.el), b0 = centro(alvoEl);
    const perto = fd || noAvatar;
    const dx = (b0.x - a0.x) * (perto ? .78 : .62), dy = (b0.y - a0.y) * (perto ? .6 : .45);
    fa.el.style.zIndex = 5;
    som(Math.random() < .5 ? 'sfx/swoosh_1' : 'sfx/swoosh_3', .7);
    await anima(fa.el, [{ transform: 'translate(0,0)' }, { transform: `translate(${dx * -.06}px,0) scale(1.04)`, offset: .25 }, { transform: `translate(${dx}px,${dy}px)` }], { duration: 380 * T, easing: 'cubic-bezier(.5,0,.9,.5)', fill: 'forwards' });
    // impacto: o que o histórico confirmou
    if (c.res === 'anulado' || c.res === 'bloqueado') {
      const s = document.createElement('div'); s.className = 'pl-escudo'; (fd ? fd.el : alvoEl).append(s);
      som('sfx/metal_clang', .8);
      if (!B && E()) E().impacto(fd ? fd.el : alvoEl, ['#bfefff', '#ffffff']);
      await anima(s, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1.05)' }, { opacity: 0, transform: 'scale(1.15)' }], { duration: 520 * T });
      s.remove();
    } else {
      som(c.res === 'destruido' ? 'sfx/espada_final' : 'sfx/espada_impacto', .85);
      const g = document.createElement('div'); g.className = 'pl-golpe'; (fd ? fd.el : alvoEl).append(g);
      if (!B) { const p = ponto(fd ? fd.el : alvoEl); soltaFx('punhal_sombra_diag', p.x, p.y, { esc: escFx() * 1.4, filtro: 'brightness(3) saturate(0)' }); }
      if (!B && E()) { E().impacto(fd ? fd.el : alvoEl); E().tremer(P.el, c.res === 'destruido' ? 8 : 4); }
      anima(g, [{ opacity: 1, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 300 * T }).then(() => g.remove());
      if (c.res === 'dano') {
        const r = P.el.getBoundingClientRect(), d = document.createElement('div'); d.className = 'pl-dano'; d.textContent = '-' + c.n + ' PE';
        d.style.left = (b0.x - r.left) + 'px'; d.style.top = (b0.y - r.top - b0.h) + 'px'; P.el.append(d);
        anima(d, [{ opacity: 0, transform: 'translate(-50%,-20%)' }, { opacity: 1, transform: 'translate(-50%,-80%)', offset: .25 }, { opacity: 0, transform: 'translate(-50%,-160%)' }], { duration: 1100 * T }).then(() => d.remove());
      }
      if (fd) await anima(fd.el, [{ transform: 'translateX(0)', filter: 'brightness(1)' }, { transform: `translateX(${Math.sign(dx) * 10}px)`, filter: 'brightness(2.6) saturate(0)' }, { transform: 'translateX(0)', filter: 'brightness(1)' }], { duration: 280 * T });
      else if (noAvatar) {
        const box = P.el.querySelector('.pl-pe.' + (ladoDef === 'e' ? 'eu' : 'op'));
        anima(box, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 * T });
        if (!B) { const p = ponto(alvoEl); soltaFx('void_faisca_b', p.x, p.y, { esc: escFx() * .8, filtro: 'sepia(1) saturate(5) hue-rotate(-30deg)' }); }
        await ferido(alvoEl, ladoDef);
        const L = S.j[ladoDef === 'e' ? eu : 1 - eu];
        if (L && L.pe <= 0) { alvoEl.classList.add('caido'); som('sfx/espada_final', .6); if (E()) E().tremer(P.el, 9); }
      } else await anima(alvoEl, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 * T });
    }
    // volta para o lugar
    anima(fa.el, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'translate(0,0)' }], { duration: 320 * T, easing: 'ease-out', fill: 'forwards' }).then(() => { fa.el.style.zIndex = ''; });
    if (c.res === 'destruido' && fd) {
      if (!B) { const p = ponto(fd.el, 'pes'); soltaFx('explosao_negra', p.x, p.y, { esc: escFx() * .9 }); }
      if (!B && E()) E().destroi(fd.el);
      fd.morto = true;
      await anima(fd.el, [{ opacity: 1, transform: 'scale(1)', filter: 'none' }, { opacity: 0, transform: 'scale(.8) translateY(12%)', filter: 'brightness(2) hue-rotate(-30deg) blur(2px)' }], { duration: 520 * T, fill: 'forwards' });
      for (const [k, f] of P.figs) if (f === fd) P.figs.delete(k);
      fd.el.remove();
    }
    await espera(340 * T);
    if (tempA) { for (const [k, f] of P.figs) if (f === fa) P.figs.delete(k); some(fa.el); }
    if (tempD && fd && fd.el.isConnected) some(fd.el);
  }

  // ---------- arena ----------
  function arenaDe(J) {
    if (!J._arena) {
      const id = J.remoto ? J.remoto.idPartida : (J.S && J.S.seed != null ? 'ia-' + J.S.seed : 'ia-' + Math.random().toString(36).slice(2));
      J._arena = E() ? E().arena(id, J.remoto && J.remoto.arena) : { id: 'deserto', nome: 'Deserto de Vaníres', img: 'assets/arenas/o_deserto.webp?v=20261217' };
    }
    return J._arena;
  }

  window.CombateHolo = {
    // antes de redesenhar a mesa: tira o palco do DOM (sem destruir) para ele sobreviver ao innerHTML
    solta() { if (P.el && P.el.isConnected) P.el.remove(); },
    depoisDoRender(mesa, J) {
      if (!mesa || !J || !J.S) return;
      try {
        const a = arenaDe(J);
        P.mesa = mesa;
        mesa.classList.add('dl-arena');
        const slot = mesa.querySelector('.dl-palco-slot'), el = monta(J);
        mesa.style.setProperty('--arena', `url('${(P.cena && P.cena.img) || a.img}')`);
        el.classList.toggle('desligado', !ligado());
        if (slot) slot.append(el);
        sincroniza(J);
        const l = novas(J); if (!l.length) return;
        const c = cenas(l); if (c.length && ligado()) enfileira(J, c);
      } catch (e) { console.warn('cena de batalha:', e); }
    },
    _cenas: cenas, _acha: acha, _elemento: elemento, _soltaFx: soltaFx, _fx: FX, arenaDe,
  };
})();
