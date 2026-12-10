window.V = window.V || {};
// Liga as cutscenes do fim do Cap. I (data/cutscenes_rayden.js) à história. Instala por último (src/main.js), por
// fora dos embrulhos da Equipe 6 (data/cutscenes_coliseu.js), e vira o caminho único da etapa 34 à 41:
//   34→35 rayden_cerco: o Ceifador cai e a cena conta o cerco, o ferimento e Zero salvando Rayden; as criaturas
//         da emboscada já caíram na cena. Rayden volta com Zero ao Posto (sem a queda na trilha), e na chegada
//         fala "Fala você. Eu mal consigo ficar de pé." (data/events.js).
//   36    rayden_castigo + centelha ao falar com o Mestre. Na volta: as katares de Rayden já na mão de Zero; as
//         armas que ele usava ficam no chão do pátio, salvas (S.pendente), e a luta da Centelha começa.
//   40→41 um_ano depois da flecha envenenada, no lugar do despertar em texto.
// Sem a imagem (ou com as cenas desligadas nos testes de fluxo), o efeito na história é o mesmo.
(function (V) {
  'use strict';
  const CR = (V.cenasRayden = {});
  const toca = (nome, depois) => { if (V.cutscene && V.cutscene.existe(nome)) V.cutscene.toca(nome, depois); else depois(); };

  // ---- 34 → 35 ----
  CR.cerco = function (G) {
    const f = G.S.flags; if (f.rayden_ferido) return;
    f.rayden_ferido = true;
    toca('rayden_cerco', () => {
      G.scene = 'play'; G.advance(35); f.cs_rayden_cerco = true;
      // o que sobrou da emboscada caiu na cena
      for (const e of G.ents) if (e.type === 'enemy' && !e.dead && /^amb_/.test(e.id || '')) { e.removed = true; e.dead = true; G.S.killed[e.id] = true; }
      const R = G.ents.find((e) => e.kind === 'companion' && e.npc === 'rayden'); if (R) { R.parado = false; R.cenaPose = null; }
      G.say([{ who: 'Rayden', text: 'Não é nada... Não olha assim. Vamos. Fica no meu passo.' }]);
    });
  };

  // ---- 36 → 38 ----
  const N11ok = (G) => !V.MISSOES || !V.MISSOES.N11 || !V.missoes || V.missoes.estado(G.S, 'N11') === 'feita';
  // as katares na mão; as armas de antes no chão do pátio (pegáveis, e continuam lá depois do nocaute)
  CR.trocaArmas = function (G) {
    const S = G.S, P = G.player, larga = [];
    for (const uid of [S.equip, S.equip2]) { const it = uid != null && G.find(uid); if (it && it.id !== 'katares_rayden') larga.push(it); }
    let k = S.inv.find((i) => i.id === 'katares_rayden');
    if (!k) { const W = V.WEAPONS.katares_rayden; k = { uid: S.uid++, id: 'katares_rayden', dur: W ? W.dur : 60, n: 1 }; S.inv.push(k); }
    S.picked.katares = true;
    const sala = G.room && G.room.id, defs = [];
    larga.forEach((it, i) => {
      S.inv = S.inv.filter((x) => x.uid !== it.uid);
      const d = { type: 'item', id: 'larg_' + it.uid, item: it.id, tx: Math.round((P.x + P.w / 2) / V.TILE) + (i ? 1 : -1), ty: 10, story: true, label: V.itemDef(it.id).name };
      const e = V.makeEntity(d, G); if (e) G.ents.push(e); defs.push(d);
    });
    S.equip = k.uid; S.equip2 = null;
    if (sala && defs.length) { S.pendente = S.pendente || {}; S.pendente[sala] = (S.pendente[sala] || []).filter((d) => !defs.some((x) => x.id === d.id)).concat(defs); }
    return larga.map((i) => i.id);
  };
  CR.castigo = function (G) {
    const f = G.S.flags; if (f.punicao) return;
    f.punicao = true; f.furia_zero = true; f.rayden_castigo_visto = true;
    toca('rayden_castigo', () => toca('centelha', () => {
      G.scene = 'play'; G.advance(36);
      const R = G.ents.find((e) => e.kind === 'companion' && e.npc === 'rayden'); if (R) { R.removed = true; R.gone = true; }
      f.rayden_levado = true;
      CR.trocaArmas(G); G.advance(37);
      V.EVENTS.centelha(G);
    }));
  };

  // ---- 40 → 41 ----
  CR.acordar = function (G, orig) {
    const S = G.S; if (S.flags.cs_um_ano) return;
    S.flags.cs_um_ano = true;
    toca('um_ano', () => {
      G.scene = 'play';
      S.poison = 0; S.hp = Math.max(S.hp, Math.round(S.maxHp * 0.45)); S.flags.rayden_ausente = true; G.advance(41);
      S.flags.ev_acordar = true;
      G.say([{ text: 'Daqui em diante, o fogo é dele.' }]);
    });
  };

  // auditorias leem o código dos eventos (e dos embrulhados) para achar os avanços de etapa
  const marca = (w, orig, extra) => { w.original = orig; w.toString = () => Function.prototype.toString.call(w) + '\n' + extra.toString() + '\n' + orig.toString(); return w; };
  CR.instala = function () {
    if (CR._ok) return; CR._ok = true;
    const EV = V.EVENTS, TK = V.TALK;
    const ferido = EV.rayden_ferido_ev;
    EV.rayden_ferido_ev = function (G) { if (!V.CUTSCENES.rayden_cerco) return ferido.apply(this, arguments); return CR.cerco(G); };
    marca(EV.rayden_ferido_ev, ferido, CR.cerco);
    const mestre = TK.mestre_posto;
    TK.mestre_posto = function (G) {
      const f = G.S.flags;
      if (f.punicao || !V.CUTSCENES.rayden_castigo || (f.rayden_caiu && !N11ok(G))) return mestre.apply(this, arguments);
      return CR.castigo(G);
    };
    marca(TK.mestre_posto, mestre, CR.castigo);
    const acordar = EV.acordar;
    EV.acordar = function (G) { if (!V.CUTSCENES.um_ano) return acordar.apply(this, arguments); return CR.acordar(G, acordar); };
    marca(EV.acordar, acordar, CR.acordar);
  };
})(window.V);
