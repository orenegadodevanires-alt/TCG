(function (V) {
  'use strict';
  // Voz de cada monstro (dados em data/vozes_monstros.js). Entra por cima de V.audio.play: os eventos
  // 'growl', 'bite', 'hurt_monstro' e 'death_monstro' chamados com { ent } tocam o kit da espécie no tom dela.
  // 'growl_far' sem ent (sustos do diretor, olhos no escuro) usa a voz de um monstro vivo da sala, baixinho:
  // o rosnado distante já diz o que está por perto. Sem ent nenhum (chefes, fendas), o comportamento antigo.
  const A = V.audio; if (!A || !A.som) return;
  const antes = A.play;
  const ultimo = {};

  function sorteia(lista, chave) {
    if (!lista || !lista.length) return null;
    let i = Math.floor(Math.random() * lista.length);
    if (lista.length > 1 && lista[i] === ultimo[chave]) i = (i + 1) % lista.length;
    ultimo[chave] = lista[i]; return lista[i];
  }
  function ref(s) {        // 'v:nome|1.5' -> ['vozes/nome', 1.5]
    if (!s) return [null, 0];
    const [r, c] = s.split('|'); const pre = { v: 'vozes/', m: 'monstros/', s: 'sfx/' }[r[0]];
    return [pre ? pre + r.slice(2) : r, c ? +c : 0];
  }
  // tom estável por indivíduo (variação pequena: dois monstros iguais não soam idênticos)
  function tomIndividual(e) { const s = String(e.id || e.kind || ''); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return 1 + ((Math.abs(h) % 9) - 4) * 0.012; }

  const Vz = V.vozes = {};
  Vz.kit = function (e) {
    const d = e && e.def; if (!d) return null;
    if (V.VOZ_HUMANAS && V.VOZ_HUMANAS[e.kind]) return { k: V.VOZES.silencio, tom: 1 };
    const sp = d.sprite || (d.draw === 'wolf' ? 'wolf' : null);
    const m = sp && V.VOZ_DE[sp];
    let k, tom;
    if (m) { k = V.VOZES[m[0]]; tom = m[1]; }
    else if (d.draw === 'carniceiro' || d.soldado || d.duelo) { k = V.VOZES.humano; tom = 1; }
    else return null;
    if (/_elite$|\(elite\)/.test(e.kind + ' ' + (d.name || ''))) tom *= 0.9;          // elite: mais grave
    if (/_chefe$/.test(e.kind) && !d.gigante) tom *= 0.84;                              // chefe de andar (mesmo corpo, voz maior)
    if (d.w && sp && !/^gig:/.test(sp) && d.w > 100) tom *= 0.92;
    return { k, tom: tom * tomIndividual(e) };
  };
  function toca(s, vol, tom) { const [r, c] = ref(s); return r ? A.som(r, vol, tom, c) : false; }
  Vz.fala = function (e, papel, vol) {
    const x = Vz.kit(e); if (!x) return false;
    const k = x.k, lista = k[papel]; if (!lista) return false;
    if (!lista.length) return true;                       // kit mudo: não cai no som genérico
    if (papel === 'ataque' && k.chanceAtaque != null && Math.random() > k.chanceAtaque) return true;
    const tomPapel = { rosnado: k.tomRosnado, ataque: k.tomAtaque, morte: k.tomMorte }[papel] || 1;
    const t = x.tom * tomPapel, s = sorteia(lista, (e.kind || '') + papel);
    const ok = toca(s, vol, t);
    if (k.duplo && (papel === 'rosnado' || papel === 'ataque')) setTimeout(() => toca(s, (vol || 1) * 0.8, t * k.duplo), 70);
    if (papel === 'morte' && k.camadaMorte) setTimeout(() => toca(k.camadaMorte, (vol || 1) * 0.8, t), 120);
    return ok;
  };
  // monstro vivo mais perto de Zero na sala (para o rosnado distante)
  function vizinho() {
    const G = V.game; if (!G || !G.ents) return null;
    const P = G.player; let best = null, bd = Infinity;
    for (const e of G.ents) { if (e.type !== 'enemy' || e.dead || !Vz.kit(e)) continue; const dd = P ? Math.abs(e.x - P.x) : 0; if (dd < bd) { bd = dd; best = e; } }
    return best;
  }

  A.play = function (nome, op) {
    const e = op && op.ent;
    if (!A.muted) {
      if (e) {
        if (nome === 'growl' && Vz.fala(e, 'rosnado', op.vol)) { A.played.push(nome); return true; }
        if (nome === 'bite' && Vz.fala(e, 'ataque', op.vol)) { A.played.push(nome); return true; }
        if (nome === 'hurt_monstro') { A.played.push(nome); return Vz.fala(e, 'dor', op.vol); }
        if (nome === 'death_monstro') { A.played.push(nome); return Vz.fala(e, 'morte', op.vol); }
      } else if (nome === 'growl_far') {
        const v = vizinho(); if (v && Vz.fala(v, 'rosnado', 0.32)) { A.played.push(nome); return true; }
      }
    }
    if (nome === 'hurt_monstro' || nome === 'death_monstro') return false;   // sem kit: sem som (melhor que um errado)
    return antes.call(A, nome, op);
  };
})((window.V = window.V || {}));
