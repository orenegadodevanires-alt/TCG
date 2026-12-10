(function (V) {
  'use strict';
  // Persistência: arquivo em disco quando empacotado (window.native, via preload do Electron),
  // localStorage no navegador, memória como último recurso. Nunca lança exceção.
  const mem = {};
  const S = (V.storage = {});
  S.mode = 'memory';

  S.get = function (key) {
    try {
      if (window.native && window.native.read) { S.mode = 'arquivo'; const v = window.native.read(key); return v ? JSON.parse(v) : null; }
    } catch (e) { V.note('storage.native.get: ' + e.message); }
    try {
      const v = window.localStorage.getItem('vanires.' + key);
      S.mode = 'localStorage';
      return v ? JSON.parse(v) : null;
    } catch (e) { /* cai para memória */ }
    return mem[key] ? JSON.parse(mem[key]) : null;
  };

  S.set = function (key, value) {
    const text = JSON.stringify(value);
    try {
      if (window.native && window.native.write) { window.native.write(key, text); S.mode = 'arquivo'; return true; }
    } catch (e) { V.note('storage.native.set: ' + e.message); }
    try { window.localStorage.setItem('vanires.' + key, text); S.mode = 'localStorage'; return true; } catch (e) { /* memória */ }
    mem[key] = text;
    return false;
  };

  S.remove = function (key) {
    try { if (window.native && window.native.remove) window.native.remove(key); } catch (e) {}
    try { window.localStorage.removeItem('vanires.' + key); } catch (e) {}
    delete mem[key];
  };
})((window.V = window.V || {}));
