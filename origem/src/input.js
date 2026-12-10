(function (V) {
  'use strict';
  // Ações lógicas -> teclas. Reconfigurável (V.input.bind) e salvo em configurações.
  const DEFAULT = {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    jump: ['Space', 'KeyZ'],
    run: ['ShiftLeft', 'ShiftRight'],
    punch: ['KeyJ'],
    kick: ['KeyK'],
    guard: ['KeyL'],
    origami: ['KeyU'],
    especial: ['KeyO'],
    mimetismo: ['KeyY'],
    interact: ['KeyE', 'Enter'],
    inv: ['KeyI', 'Tab'],
    docs: ['KeyM'],
    ficha: ['KeyC'],          // atributos e técnicas (ficha de Zero)
    mapa: ['KeyN'],           // mapa do mundo (dado por Rayden)
    pause: ['Escape', 'KeyP'],
  };
  const PAD = { jump: 0, punch: 2, kick: 3, guard: 7, origami: 6, interact: 1, inv: 4, pause: 9, run: 5, especial: 10, mimetismo: 11, ficha: 8 };

  const I = (V.input = {
    map: JSON.parse(JSON.stringify(DEFAULT)),
    keys: {},
    prev: {},
    virtual: null, // usado pelos testes: { acao: true }
    pad: {},
    padPrev: {},
    actions: Object.keys(DEFAULT),
  });

  I.bind = function (action, codes) { I.map[action] = codes.slice(); };

  // toque curto entre dois quadros não se perde: a tecla fica "batida" até a próxima leitura
  // (com o jogo lento, apertar e soltar o Esc antes do quadro seguinte sumia: a pausa não fechava)
  I.hit = {};
  window.addEventListener('keydown', (e) => {
    I.keys[e.code] = true; if (!e.repeat) I.hit[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { I.keys[e.code] = false; });
  window.addEventListener('blur', () => { I.keys = {}; I.hit = {}; });

  function padState() {
    const out = {};
    const pads = (navigator.getGamepads && navigator.getGamepads()) || [];
    for (const p of pads) {
      if (!p) continue;
      const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      if (ax < -0.4 || (p.buttons[14] && p.buttons[14].pressed)) out.left = true;
      if (ax > 0.4 || (p.buttons[15] && p.buttons[15].pressed)) out.right = true;
      if (ay < -0.5 || (p.buttons[12] && p.buttons[12].pressed)) out.up = true;
      if (ay > 0.5 || (p.buttons[13] && p.buttons[13].pressed)) out.down = true;
      for (const a in PAD) if (p.buttons[PAD[a]] && p.buttons[PAD[a]].pressed) out[a] = true;
    }
    return out;
  }

  function isDown(a) {
    if (I.virtual) return !!I.virtual[a];
    for (const c of I.map[a]) if (I.keys[c] || I.hit[c]) return true;
    return !!I.pad[a] || !!(I.touch && I.touch[a]);
  }

  // Atualizar uma vez por quadro, ANTES da lógica.
  I.pend = {};
  I.poll = function () {
    I.pad = I.virtual ? {} : padState();
    I.cur = {};
    for (const a of I.actions) I.cur[a] = isDown(a) || !!I.pend[a];
    I.hit = {}; I.pend = {};
  };
  I.down = (a) => !!(I.cur && I.cur[a]);
  I.pressed = (a) => !!(I.cur && I.cur[a] && !I.prev[a]);
  // Depois da lógica.
  I.endFrame = function () { I.prev = Object.assign({}, I.cur); };
  I.consume = function (a) { if (I.prev) I.prev[a] = true; };
  // Quadro congelado (parada de impacto): a lógica não leu a entrada. O aperto que nasceu agora fica
  // guardado para o quadro seguinte e o estado anterior não avança (sem isso, o Esc ou o golpe
  // apertado durante o congelamento se perdia, mesmo segurado).
  I.segura = function () { if (I.cur) for (const a in I.cur) if (I.cur[a] && !I.prev[a]) I.pend[a] = true; };
})((window.V = window.V || {}));
