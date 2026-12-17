/* Cenário vivo do palco de batalha (17/12/2026).
   Desenha o fundo do palco em WebGL e anima partes da própria pintura:
   água ondulando (e cachoeira escorrendo), folhagem e bandeiras balançando, tochas/fogueiras/janelas
   tremulando com halo de luz, cristais pulsando, nuvens passando no céu, fumaça subindo e profundidade
   (a frente mexe mais que o fundo). Só aparência: não lê nem decide nada do jogo.
   - Máscaras: fogo/brilho, folhagem e céu saem da cor da imagem (serve também para a arte dos Campos);
     água, cachoeira, bandeiras e fumaça vêm da tabela ZONAS (marcadas à mão, coordenadas 0..1 da imagem).
   - Sem WebGL ou no modo Básico: devolve null e o palco fica com a imagem parada de sempre. */
(function () {
  'use strict';

  // ---------- zonas marcadas à mão por cenário (x, y, largura, altura em 0..1 da imagem) ----------
  // agua: ondula; queda: escorre para baixo; pano: balança (bandeiras/estandartes); fumaca: [x, y, tamanho]
  const ZONAS = {
    deserto: { chao: .85, pano: [[.575, .56, .05, .14]], ceu: .42, fogo: 0 },
    valfendra_dia: { chao: .8, base: 'muralha', agua: [[0, .92, .22, .08]], fumaca: [[.135, .55, .8], [.49, .62, .7], [.42, .87, .9], [.68, .67, .7], [.84, .86, .9], [.97, .55, .7], [.96, .78, .8]], ceu: .42 },
    floresta: { chao: .86, ceu: 0 },
    ruinas: { chao: .85, ceu: .36, fogo: 0 },
    masmorra: { chao: .64, ceu: 0 },
    caverna: { chao: .93, agua: [[.1, .6, .9, .2]], ceu: 0 },
    coliseu: { chao: .85, pano: [[.72, .24, .04, .08]], ceu: .3, fogo: 0 },
    fortaleza: { chao: .85, pano: [[.665, .1, .05, .08], [.815, .13, .045, .07], [.23, .23, .03, .04]], ceu: .38 },
    valfendra_noite: { chao: .8, base: 'muralha', agua: [[0, .92, .22, .08]], fumaca: [[.135, .55, .8], [.49, .62, .7], [.42, .87, .9], [.68, .67, .7], [.84, .86, .9], [.97, .55, .7], [.96, .78, .8]], ceu: .42 },
    catedral: { chao: .92, ceu: .5 },
    penhascos: { chao: .8, base: 'rocha', queda: [[.362, .46, .06, .5]], pano: [[.47, .09, .04, .07], [.55, .09, .035, .06], [.77, .27, .035, .06]], ceu: .3 },
    subsolo: { chao: .84, fumaca: [[.735, .42, 1], [.8, .3, .9], [.47, .58, .6], [.665, .58, .6]], ceu: 0 },
    int_templo: { chao: .88, ceu: 0 },
    acampamento: { chao: .88, pano: [[.42, .2, .03, .12], [.66, .33, .04, .14]], fumaca: [[.225, .4, 1.1], [.77, .3, .9], [.86, .35, .6], [.2, .13, 1.3]], ceu: .28 },
  };

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
  const FS = `precision mediump float;
varying vec2 v;
uniform sampler2D img,msk,hal;
uniform vec2 esc,des,cam;
uniform float t,forca,campo;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 u=v*esc+des;                                   // cover-fit
  float prof=smoothstep(.25,1.,u.y);                  // embaixo = perto
  u+=cam*(prof-.35)*.018*forca;                       // profundidade
  vec4 m=texture2D(msk,u);
  float agua=m.r, fol=m.g, ceu=m.a;
  float queda=step(.5,m.b)*(m.b-.5)*2., fogo=(1.-step(.5,m.b))*m.b*2.;
  vec2 d=vec2(0.);
  d.x+=agua*sin(u.y*190.+t*2.1)*.0016+agua*sin(u.x*60.+t*1.3)*.0008;
  d.y+=agua*sin(u.x*140.+t*1.7)*.0009;
  float vento=sin(t*1.25+u.x*9.+u.y*4.)+.5*sin(t*2.3+u.x*23.);
  d.x+=fol*vento*.0026*(1.2-u.y);
  d.y+=fol*sin(t*1.9+u.x*31.)*.0007;
  vec3 c=texture2D(img,u+d*forca).rgb;
  // cachoeira: faixas claras descendo
  float fl=n(vec2(u.x*90.,u.y*14.-t*3.2));
  float lq=dot(c,vec3(.3,.59,.11));
  c+=queda*smoothstep(.22,.55,lq)*vec3(.85,.92,1.)*pow(fl,2.)*.6*forca;
  // água: cintilar
  float br=pow(n(u*vec2(170.,420.)+vec2(t*.5,t*.9)),9.)*n(u*vec2(30.,60.)-t*.3)*2.2;
  c+=agua*vec3(.75,.9,1.)*br*.6*forca;
  c*=1.-agua*.06*sin(u.x*40.+u.y*90.+t*1.4);
  // fogo/brilho: tremula; frio (cristal) pulsa devagar
  float quente=step(c.b+.05,c.r);
  float tre=mix(.55+.45*sin(t*1.6+u.x*13.),.6+.4*n(vec2(t*9.,u.x*40.+u.y*30.)),quente);
  c*=1.+fogo*(tre-.55)*.9*forca;
  vec3 hl=texture2D(hal,u).rgb;
  float th=mix(.7+.3*sin(t*1.3),.62+.38*n(vec2(t*6.,u.y*3.)),step(hl.b,hl.r));
  c+=hl*th*.55*forca;
  // céu: nuvens passando + leve brilho
  float nu=n(vec2(u.x*3.-t*.035,u.y*7.))*.6+n(vec2(u.x*7.-t*.06,u.y*15.))*.4;
  c=mix(c,c*1.06+vec3(.07,.065,.06)*smoothstep(.45,.8,nu),ceu*forca);
  gl_FragColor=vec4(c,1.);
}`;

  function compila(gl, tipo, src) { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function textura(gl, fonte, liso) {
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, liso === false ? gl.NEAREST : gl.LINEAR);
    if (fonte instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, MW, MH, 0, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    return tx;
  }

  // ---------- máscaras a partir da imagem ----------
  const MW = 320, MH = 180;
  function caixa(src, w, h, r) {           // desfoque em caixa (2 passadas), canal único
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += src[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { tmp[y * w + x] = s / (2 * r + 1); s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; } }
    return out;
  }
  function mascaras(im, z) {
    const cv = document.createElement('canvas'); cv.width = MW; cv.height = MH;
    const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, MW, MH);
    const px = cx.getImageData(0, 0, MW, MH).data, N = MW * MH;
    const L = new Float32Array(N);
    for (let i = 0; i < N; i++) L[i] = (px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11) / 255;
    const Lm = caixa(L, MW, MH, 6), Lv = caixa(L.map((x) => x * x), MW, MH, 3), Lm3 = caixa(L, MW, MH, 3);
    const fogo = new Float32Array(N), frio = new Float32Array(N);
    const o = new Uint8Array(N * 4);
    const ceuY = z.ceu == null ? .35 : z.ceu, temFogo = z.fogo !== 0;
    for (let i = 0; i < N; i++) {
      const r = px[i * 4] / 255, g = px[i * 4 + 1] / 255, b = px[i * 4 + 2] / 255, y = Math.floor(i / MW) / MH;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0, ex = L[i] - Lm[i];
      // fogo: claro, quente e bem mais claro que a vizinhança (tocha, fogueira, janela acesa)
      if (temFogo && r > .72 && g > .28 && r > b + .3 && g > b && ex > .11 && sat > .35) fogo[i] = Math.min(1, (ex - .11) * 6 + (r - .72) * 3);
      // brilho frio: cristal/magia ciano ou azul
      if (b > .5 && g > .45 && r < b - .12 && ex > .07 && sat > .3) frio[i] = Math.min(1, (ex - .07) * 7);
      // folhagem: verde dominante (amarelado conta), fora do céu
      let fol = 0;
      if (g > r * 1.04 && g > b * 1.18 && sat > .14 && L[i] > .07 && !frio[i]) fol = Math.min(1, (g - Math.max(r, b)) * 9);
      // céu: alto da imagem, liso (pouca variação)
      let ceu = 0;
      if (y < ceuY) { const vr = Math.max(0, Lv[i] - Lm3[i] * Lm3[i]); ceu = Math.max(0, 1 - vr * 900) * Math.min(1, (ceuY - y) / Math.max(.05, ceuY * .5)); }
      o[i * 4 + 1] = fol * 150; o[i * 4 + 3] = ceu * 255;
      o[i * 4 + 2] = Math.max(fogo[i], frio[i]) * 127;
    }
    const pinta = (lista, f) => (lista || []).forEach(([x, y, w, h]) => {
      for (let yy = Math.floor(y * MH); yy < Math.min(MH, Math.ceil((y + h) * MH)); yy++) for (let xx = Math.floor(x * MW); xx < Math.min(MW, Math.ceil((x + w) * MW)); xx++) f((yy * MW + xx) * 4, (xx / MW - x) / w, (yy / MH - y) / h);
    });
    pinta(z.agua, (k, a, b) => { o[k] = 255 * Math.min(1, a * 8, (1 - a) * 8, b * 6, 1); o[k + 1] = 0; });
    pinta(z.queda, (k, a) => { o[k + 2] = 128 + 127 * Math.min(1, a * 5, (1 - a) * 5); });
    pinta(z.pano, (k, a) => { o[k + 1] = 255 * Math.min(1, .4 + a); });
    // halo: brilho desfocado em volta das luzes (cor quente ou fria)
    const hf = caixa(caixa(fogo, MW, MH, 4), MW, MH, 3), hc = caixa(caixa(frio, MW, MH, 4), MW, MH, 3);
    const q = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      const a = Math.min(1, hf[i] * 3.2), c = Math.min(1, hc[i] * 3.2);
      q[i * 4] = 255 * Math.min(1, a * 1 + c * .25); q[i * 4 + 1] = 255 * Math.min(1, a * .55 + c * .85); q[i * 4 + 2] = 255 * Math.min(1, a * .18 + c * 1); q[i * 4 + 3] = 255;
    }
    return { msk: o, hal: q };
  }

  // ---------- fumaça (desenhada no canvas de partículas do palco) ----------
  function novaPuff(f) { return { x: f[0] + (Math.random() - .5) * .006, y: f[1], s: f[2], v: .5 + Math.random() * .5, k: 0, dx: (Math.random() - .5) * .02 }; }

  const vivos = new Set();
  function cria(el, cena, nivel) {
    if (nivel === 'basico' || !window.WebGLRenderingContext) return null;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    const gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    if (!gl) return null;
    let prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compila(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compila(gl, gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn('cenário vivo desligado:', e.message); return null; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['img', 'msk', 'hal', 'esc', 'des', 'cam', 't', 'forca', 'campo'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });
    const z = zonaDe(cena);
    const V = { el, cv, gl, U, pronto: false, iw: 16, ih: 9, z, fumaca: [], nivel, posY: cena.campo ? .38 : .62, morto: false };
    const im = new Image();
    im.onload = () => {
      if (V.morto) return;
      try {
        const m = mascaras(im, z);
        gl.activeTexture(gl.TEXTURE0); textura(gl, im); gl.uniform1i(U.img, 0);
        gl.activeTexture(gl.TEXTURE1); textura(gl, m.msk); gl.uniform1i(U.msk, 1);
        gl.activeTexture(gl.TEXTURE2); textura(gl, m.hal); gl.uniform1i(U.hal, 2);
        V.iw = im.naturalWidth; V.ih = im.naturalHeight; V.pronto = true;
        el.style.backgroundImage = 'none'; el.append(cv); el.classList.add('vivo');
      } catch (e) { console.warn('cenário vivo:', e.message); }
    };
    im.src = cena.img;
    vivos.add(V);
    return V;
  }
  // Campo com palco próprio: chão plano no terço de baixo; arte de carta: plataformas de pedra
  function zonaDe(cena) {
    if (cena.campo) return cena.palco ? { chao: .86, ceu: .3 } : { ceu: .3, base: 'rocha' };
    return ZONAS[cena.id] || { ceu: .35 };
  }
  // pés das figuras ficam a ~77% da altura do fundo (.pl-bg passa 4% de cada lado; POS.y 19..33%)
  function alinhaY(z, ey, posY) {
    return z && z.chao ? Math.max(0, Math.min(1 - ey, z.chao - .77 * ey)) : (1 - ey) * posY;
  }
  // dados do chão para quem usa a imagem parada (Básico / sem WebGL): posição CSS e se precisa de plataforma
  function chao(cena, W, H) {
    const z = zonaDe(cena), base = z.base || null;
    if (!z || !z.chao || !W || !H) return { pos: null, base };
    const ey = Math.min(1, (16 / 9) / (W / H)), dy = alinhaY(z, ey, .62);
    return { pos: ey >= 1 ? 50 : Math.round(dy / (1 - ey) * 1000) / 10, base };
  }
  function desenha(V, t) {
    if (!V.pronto || V.morto) return;
    const { cv, gl, U } = V, W = V.el.clientWidth, H = V.el.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(V.nivel === 'ultra' ? 2 : 1.25, window.devicePixelRatio || 1);
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    // cover-fit com a posição vertical do CSS antigo (arena 62%, Campo 38%)
    const ra = W / H, ri = V.iw / V.ih;
    let ex = 1, ey = 1; if (ra > ri) ey = ri / ra; else ex = ra / ri;
    V.ex = ex; V.ey = ey; V.dx = (1 - ex) / 2;
    // chão da pintura na linha dos pés (pés a ~76% da altura do palco; o fundo passa 4% de cada lado)
    V.dy = alinhaY(V.z, ey, V.posY);
    const s = t / 1000;
    V.cam = [Math.sin(s * .11) * 1, Math.sin(s * .07 + 1) * .6];
    gl.uniform2f(U.esc, ex, ey); gl.uniform2f(U.des, V.dx, V.dy);
    gl.uniform2f(U.cam, V.cam[0], V.cam[1]);
    gl.uniform1f(U.t, s % 3600); gl.uniform1f(U.forca, V.nivel === 'medio' ? .6 : 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  // fumaça subindo dos pontos marcados (desenhada no canvas de fundo do palco, por cima da pintura)
  function desenhaFumaca(V, ctx, W, H, dt) {
    if (!V || !V.pronto || !V.z.fumaca || V.nivel === 'medio') return;
    const fs = V.z.fumaca, d = Math.min(3, dt / 16.7);
    const alvo = fs.length * (V.nivel === 'ultra' ? 9 : 5);
    while (V.fumaca.length < alvo) { const p = novaPuff(fs[V.fumaca.length % fs.length]); p.k = Math.random(); V.fumaca.push(p); }
    // o palco (.pl-bg) passa 4% de cada lado: converte coordenada da imagem para o palco
    const bw = W * 1.08, bh = H * 1.08, ox = -W * .04, oy = -H * .04;
    for (let i = 0; i < V.fumaca.length; i++) {
      const p = V.fumaca[i];
      p.k += .0016 * p.v * d;
      if (p.k >= 1) { Object.assign(p, novaPuff(fs[i % fs.length])); continue; }
      const u = p.x + p.dx * p.k + Math.sin(p.k * 5 + i) * .004, vv = p.y - p.k * .16 * p.s;
      const x = ox + ((u - V.dx) / V.ex) * bw, y = oy + ((vv - V.dy) / V.ey) * bh;
      const r = (4 + p.k * 22) * p.s * H / 300, a = Math.sin(p.k * Math.PI) * .16;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(190,185,178,${a})`); g.addColorStop(1, 'rgba(190,185,178,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
    }
  }
  function solta(V) {
    if (!V) return;
    V.morto = true; vivos.delete(V);
    try { const ext = V.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { /* nada */ }
  }

  window.CenarioVivo = { cria, desenha, desenhaFumaca, solta, chao, ZONAS, _mascaras: mascaras };
})();
