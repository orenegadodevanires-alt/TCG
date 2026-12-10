(function (V) {
  'use strict';
  // Ícones dos itens com a arte do autor (pedido de 14/11: "itens que ainda não estão usando imagens originais").
  // As peças da arte (ingredientes, partes de monstro, comida, vasos) foram limpas do rótulo de texto em
  // assets/icones_itens/<nome>.png (tools/icones_itens.py); engrenagens, frascos e placas vêm de assets/mecanismos;
  // selos e lacres usam os emblemas dos clãs (src/emblemas.js). Cada item sem ícone próprio aponta para a peça da
  // arte mais próxima do que ele é. (Recriado em 18/11 sobre a 2.2.0.)
  const II = (V.iconesItens = {});
  const ARQ = {
    // pano, couro, papel
    trapo: 'pano', traje_exercicio: 'pano', seda_toca: 'feixe', couro_duna: 'couro', tira_blade: 'couro', luneta: 'couro',
    passe_mensageiro: 'pergaminho', juramento_recomeco: 'pergaminho', mapa_laminas: 'pergaminho', carta_dalia: 'pergaminho', carta_koani: 'pergaminho',
    resposta_onsep: 'pergaminho', om_relatorio_roubado: 'pergaminho', om_mandato: 'pergaminho',
    // bolsas e recipientes
    bolsa: 'marmita', bolsa_maior: 'marmita', cantil_vazio: 'marmita', om_amostra_agua: 'marmita', bolsa_moedas: 'moedas',
    cha_raiz: 'pote_verde', balsamo: 'pote', elixir_folego: 'frasco_laranja', frasco_dourado: 'frasco_dourado',
    lanterna: 'oleo', seiva_negra: 'oleo', brasa: 'frasco_redondo',
    // comida
    racao_fozag: 'carne_seca', pao_fresco: 'pao',
    // madeira, pedra, pó
    estaca_marcada: 'galho', giz_runico: 'galho',
    po_osso: 'osso', po_ruina: 'cinza', sal_pedra: 'pedras', pepita: 'pedras', lasca_ruina: 'pedras', lasca_selo: 'pedras', om_pedra_runica: 'pedras',
    om_cicatriz_1: 'pedras', om_cicatriz_2: 'pedras', om_cicatriz_3: 'pedras',
    raiz_amarga: 'raiz', casca_espinho: 'folha', pena_vento: 'pena', pena_escarpa: 'pena',
    cinza_fosso: 'cinza', cinza_viva: 'cinza', po_sombrio: 'cinza', om_amostra_cinza: 'cinza',
    // osso e partes de bicho
    osso: 'osso', osso_lobo: 'osso', osso_lamina: 'osso', boneco_osso: 'osso', piao_pipo: 'osso',
    nucleo_fera: 'coracao', coracao_torre: 'coracao', nucleo_rachado: 'glandula', om_amostra_respira: 'glandula', glandula_lodo: 'glandula', gema_rubra: 'glandula',
    olho_lodo: 'geleia', escama_lodo: 'escamas', casco_duna: 'ovo', cristal_toca: 'cristal',
    ferrao_vespa: 'chifre', garra_paredao: 'chifre', chifre_topo: 'chifre',
  };
  // peças de mecanismo da arte (assets/mecanismos): engrenagens, frascos de laboratório, placas
  const MEC = {
    engrenagem_torta: 'eng_ferro_c', engrenagem: 'eng_bronze_a', om_peca_sino: 'eng_bronze_b', peca_ferro: 'eng_ferro_a', peca_portao: 'eng_setor',
    simbolo: 'placa_redonda', simbolo_final: 'placa_octogono', fusivel: 'frasco_b', om_amostra_rasgo: 'frasco_a', agua_turva: 'frasco_e', frasco_mortal: 'frasco_c',
  };
  // conjuntos já existentes da arte (V.art.propIcon): [conjunto, nome]
  const PROP = {
    fragmento: ['chaves', 'fragmentada'], liga: ['chaves', 'haste'], corrente_velha: ['chaves', 'haste'], om_ferro_ancora: ['chaves', 'haste'], om_ancora: ['chaves', 'escudo'],
    chave_ferro_velho: ['chaves', 'ferro'], lente_faris: ['ervas', 'baga_amarga'],
  };
  // lacres e selos: o emblema do clã
  const EMB = { selo_boamek: 'boamek', selo_onsep: 'onsep', selo_koani: 'koani', selo_vanberk: 'vanberk', artefato_fozag: 'fozag' };
  II.ARQ = ARQ; II.MEC = MEC; II.PROP = PROP; II.EMB = EMB;
  const imgs = {};
  const img = (n, mec) => { const k = (mec ? 'm:' : '') + n; let i = imgs[k]; if (!i && typeof Image !== 'undefined') { i = imgs[k] = new Image(); i.decoding = 'async'; i.src = mec ? 'assets/mecanismos/' + n + '.webp' : 'assets/icones_itens/' + n + '.png'; } return i; };
  const ok = (i) => i && i.complete && i.naturalWidth > 0;
  II.pre = () => { for (const k in ARQ) img(ARQ[k]); for (const k in MEC) img(MEC[k], true); img('couro'); };
  const desenhaImg = (ctx, i, x, y, s) => { const k = s / Math.max(i.naturalWidth, i.naturalHeight); ctx.drawImage(i, x - i.naturalWidth * k / 2, y - i.naturalHeight * k / 2, i.naturalWidth * k, i.naturalHeight * k); };
  // desenha o ícone de arte de um item ou material; devolve false se não tiver (aí vale o desenho antigo)
  II.desenha = function (ctx, id, x, y, s) {
    s = s || 30;
    if (ARQ[id]) { const i = img(ARQ[id]); if (ok(i)) { desenhaImg(ctx, i, x, y, s * 1.15); return true; } }
    if (MEC[id]) { const i = img(MEC[id], true); if (ok(i)) { desenhaImg(ctx, i, x, y, s * 1.1); return true; } }
    if (PROP[id] && V.art.propIcon && V.art.propIcon(ctx, PROP[id][0], PROP[id][1], x, y, s * 1.15)) return true;
    if (EMB[id] && V.emblemas && V.emblemas.img) { const i = V.emblemas.img(EMB[id]); if (ok(i)) { desenhaImg(ctx, i, x, y, s * 1.05); return true; } }
    if (id === 'katana_rubi_quebrada' && V.WEAPONS && V.WEAPONS.katana_rubi) {      // a lâmina rubra partida em duas
      V.drawItem(ctx, 'katana_rubi', x, y, s);
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.85); ctx.fillStyle = 'rgba(20,12,10,0.95)'; ctx.fillRect(-1.6, -s * 0.5, 3.2, s); ctx.restore();
      return true;
    }
    const d = V.itemDef && V.itemDef(id);
    if (d && d.slot === 'cinto' && !(V.equipamento && V.equipamento.iconePeca && V.equipamento.iconePeca(id))) {   // cinto sem arte: o couro enrolado
      const i = img('couro'); if (ok(i)) { desenhaImg(ctx, i, x, y, s * 1.1); return true; }
    }
    return false;
  };
  II.tem = (id) => !!(ARQ[id] || MEC[id] || PROP[id] || EMB[id] || id === 'katana_rubi_quebrada');

  II.instala = function () {
    if (II._ok) return; II._ok = true; II.pre();
    const dr = V.drawItem;
    V.drawItem = function (ctx, id, x, y, s) { if (II.desenha(ctx, id, x, y, s)) return; return dr.apply(this, arguments); };
    // material no chão (engrenagem torta, ossos...): a arte do material no lugar do desenho por código
    const M = V.KINDS && V.KINDS.material;
    if (M && M.draw) {
      const d0 = M.draw;
      M.draw = function (ctx, cam) {
        if (!II.tem(this.mat)) return d0.apply(this, arguments);
        const x = this.x - cam.x, y = this.y - cam.y - 14 + Math.sin(this.bob || 0) * 1.5;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 24); g.addColorStop(0, 'rgba(255,220,140,0.25)'); g.addColorStop(1, 'rgba(255,220,140,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 26, y - 26, 52, 52);
        ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, this.y - cam.y - 2, 13, 3.5, 0, 0, 7); ctx.fill(); ctx.restore();
        if (!II.desenha(ctx, this.mat, x, y, 30)) d0.apply(this, arguments);
      };
    }
  };
})((window.V = window.V || {}));
