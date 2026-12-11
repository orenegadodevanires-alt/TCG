(function (V) {
  'use strict';
  // Áudio 100% sintetizado (sem arquivos). Falha silenciosa quando não há dispositivo de áudio.
  const A = (V.audio = { ctx: null, master: null, wind: null, muted: false, played: [] });

  function ensure() {
    if (A.ctx) return A.ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.gain.value = 0.5;
      A.master.connect(A.ctx.destination);
    } catch (e) { A.ctx = null; }
    return A.ctx;
  }
  A.unlock = function () { const c = ensure(); if (c && c.state === 'suspended') c.resume().catch(() => {}); };
  window.addEventListener('keydown', A.unlock, { once: false });
  window.addEventListener('pointerdown', A.unlock);

  function noise(dur, type, f0, f1, vol) {
    const c = ensure(); if (!c || A.muted) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, c.currentTime); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), c.currentTime + dur);
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(A.master); s.start();
  }
  function tone(freq, dur, type, vol, slide) {
    const c = ensure(); if (!c || A.muted) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(A.master); o.start(); o.stop(c.currentTime + dur);
  }

  const SFX = {
    jump: () => noise(0.12, 'highpass', 600, 1800, 0.12),
    land: () => noise(0.1, 'lowpass', 500, 120, 0.25),
    punch: () => { noise(0.09, 'bandpass', 900, 300, 0.4); tone(120, 0.09, 'square', 0.12, 60); },
    kick: () => { noise(0.13, 'bandpass', 700, 200, 0.5); tone(90, 0.13, 'square', 0.15, 45); },
    swing: () => noise(0.1, 'highpass', 1200, 3000, 0.1),
    hurt: () => { tone(200, 0.25, 'sawtooth', 0.18, 70); noise(0.15, 'lowpass', 900, 200, 0.3); },
    pickup: () => { tone(520, 0.08, 'triangle', 0.2); setTimeout(() => tone(780, 0.12, 'triangle', 0.2), 70); },
    growl: () => { tone(90, 0.5, 'sawtooth', 0.16, 55); noise(0.45, 'lowpass', 400, 120, 0.25); },
    bite: () => { noise(0.08, 'bandpass', 1500, 600, 0.35); },
    door: () => { noise(0.6, 'lowpass', 400, 80, 0.4); },
    stake: () => { noise(0.18, 'lowpass', 300, 80, 0.5); tone(70, 0.2, 'square', 0.2, 40); },
    bell: () => { tone(440, 1.6, 'sine', 0.25); tone(662, 1.4, 'sine', 0.12); },
    save: () => { tone(392, 0.18, 'triangle', 0.2); setTimeout(() => tone(523, 0.25, 'triangle', 0.2), 120); },
    ui: () => tone(660, 0.05, 'square', 0.07),
    death: () => { tone(160, 0.9, 'sawtooth', 0.2, 40); },
    step: () => noise(0.05, 'lowpass', 700, 300, 0.08),
    drip: () => { tone(1500 + Math.random() * 500, 0.06, 'sine', 0.05, 700); },
    heart: () => { tone(58, 0.12, 'sine', 0.5, 40); setTimeout(() => tone(52, 0.14, 'sine', 0.4, 36), 140); },
    creak: () => { tone(120, 0.9, 'sawtooth', 0.07, 70); noise(0.8, 'bandpass', 500, 200, 0.12); },
    whisper: () => noise(1.2, 'bandpass', 2500, 1500, 0.05),
    scream: () => {      // susto: rajada de ruído + gritos dissonantes + pancada grave
      noise(0.9, 'bandpass', 1800, 900, 0.9); noise(0.5, 'highpass', 3000, 6000, 0.5);
      tone(520, 0.9, 'sawtooth', 0.5, 1100); tone(555, 0.9, 'sawtooth', 0.45, 1180); tone(1040, 0.8, 'square', 0.25, 2100);
      tone(48, 0.7, 'sine', 0.9, 30); noise(0.25, 'lowpass', 200, 50, 1.0);
    },
    growl_far: () => { tone(70, 1.6, 'sawtooth', 0.09, 38); noise(1.4, 'lowpass', 250, 60, 0.1); },
  };
  A.play = function (name) {
    A.played.push(name); if (A.played.length > 100) A.played.shift();
    if (A.muted) return;
    try { if (SFX[name]) SFX[name](); } catch (e) { /* sem áudio */ }
  };

  // abafa o ambiente (silêncio antes do susto): 0..1
  // (com o som desligado na pausa o volume fica em zero: a troca de sala chama duck(0) e religava o som)
  A.duck = function (v) { const c = ensure(); if (!c || !A.master) return; A.master.gain.cancelScheduledValues(c.currentTime); const b = A.baseGain == null ? 0.5 : A.baseGain; A.master.gain.linearRampToValueAtTime(A.muted ? 0 : v >= 1 ? b : b * (1 - v * 0.85), c.currentTime + 0.4); };   // baseGain: volume geral × efeitos (src/trilha.js)
  // volta ao título: o som do mundo (vento, zumbido das cavernas, tensão) para; não cria o contexto de áudio
  A.calaMundo = function () {
    const c = A.ctx; if (!c) return;
    for (const g of [A.wind && A.wind.g, A.drone, A.tens && A.tens.g]) if (g) { try { g.gain.cancelScheduledValues(c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 0.6); } catch (e) { /* */ } }
  };
  // zumbido grave das cavernas (liga/desliga)
  A.setDrone = function (on) {
    const c = ensure(); if (!c) return;   // mudo já zera o master; desligar precisa funcionar mesmo mudo
    if (!A.drone) { const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = 54; o2.type = 'sine'; o2.frequency.value = 57.5; g.gain.value = 0; o.connect(g); o2.connect(g); g.connect(A.master); o.start(); o2.start(); A.drone = g; }
    A.drone.gain.linearRampToValueAtTime(on ? 0.07 : 0, c.currentTime + 1.5);
  };

  // Tensão: um grave que respira junto com o medo (0..1). Não é música, é pressão no peito.
  A.setTension = function (level) {
    const c = ensure(); if (!c) return;   // mudo já zera o master; desligar precisa funcionar mesmo mudo
    if (!A.tens) {
      const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = 41;
      lfo.type = 'sine'; lfo.frequency.value = 0.22; lg.gain.value = 5;
      f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0;
      lfo.connect(lg); lg.connect(o.frequency);
      o.connect(f); f.connect(g); g.connect(A.master); o.start(); lfo.start();
      A.tens = { g, o, lfo, f };
    }
    const v = Math.max(0, Math.min(1, level));
    A.tens.g.gain.linearRampToValueAtTime(v * 0.075, c.currentTime + 0.8);
    A.tens.lfo.frequency.linearRampToValueAtTime(0.18 + v * 0.75, c.currentTime + 0.8);
    A.tens.f.frequency.linearRampToValueAtTime(140 + v * 240, c.currentTime + 0.8);
  };

  // Vento ambiente contínuo (intensidade 0..1)
  A.setWind = function (level) {
    const c = ensure(); if (!c) return;   // mudo já zera o master; desligar precisa funcionar mesmo mudo
    if (!A.wind) {
      const n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6;
      const g = c.createGain(); g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(A.master); s.start();
      A.wind = { g, f };
    }
    A.wind.g.gain.linearRampToValueAtTime(0.02 + level * 0.22, c.currentTime + 0.5);
    A.wind.f.frequency.linearRampToValueAtTime(350 + level * 700, c.currentTime + 0.5);
  };
})((window.V = window.V || {}));
