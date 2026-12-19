// ★点数(設計書 9 章)。純粋な計算。画面・音には触らない。main が返り値を UI へ渡す。
import { CONFIG } from './config.js';
import { sizeK } from './materials.js';

export const Score = {
  score: 0, combo: 0, maxCombo: 0, chainCount: 0, comboT: 0, destroyed: 0, total: 0, perfect: false,
  bonusText: null,

  reset(total) {
    this.score = 0; this.combo = 0; this.maxCombo = 0; this.chainCount = 0; this.comboT = 0;
    this.destroyed = 0; this.total = total; this.perfect = false;
  },

  // 1秒ごとに呼ぶ(コンボの窓)。返り値: コンボが切れたら true
  step(dt) {
    if (this.combo > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) { this.combo = 0; return true; }
    }
    return false;
  },
  comboLeft() { return this.combo > 0 ? Math.max(0, this.comboT / CONFIG.COMBO_WINDOW) : 0; },
  comboMul() { return Math.min(CONFIG.COMBO_MAX, 1 + CONFIG.COMBO_STEP * Math.max(0, this.combo - 1)); },

  // 1つ壊れた。obj = { pts, maxDim, countAs } / chain = 巻きこみで壊れたか。返り値 { pts, combo, chain, big }
  onDestroy(obj, chain) {
    if (obj.countAs !== 0) this.destroyed += (obj.countAs == null ? 1 : obj.countAs);
    this.combo += 1; this.comboT = CONFIG.COMBO_WINDOW;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (chain) this.chainCount += 1;
    const base = obj.pts != null ? obj.pts : 10;
    let pts = base * (chain ? CONFIG.CHAIN_MUL : 1) * this.comboMul();
    pts = Math.round(pts / 5) * 5;
    this.score += pts;
    return { pts, combo: this.combo, chain, big: base >= CONFIG.BIG_PTS, comboBig: this.combo % 10 === 0 && this.combo >= 10 };   // 大きい「〇〇コンボ!」は 10の倍数だけ
  },

  // 特別ボーナス(コンボ倍率はかけない)
  bonus(name) {
    const v = CONFIG.BONUS[name] || 0;
    this.score += v;
    return v;
  },

  ratio() { return this.total > 0 ? Math.min(1, this.destroyed / this.total) : 0; },

  // ぜんぶ壊した: 残り秒数 × 100
  perfectBonus(secLeft) {
    const v = Math.max(0, Math.floor(secLeft)) * CONFIG.PERFECT_PER_SEC;
    this.score += v; this.perfect = true;
    return v;
  },

  stars(ratio) {
    let n = 0;
    for (const t of CONFIG.STARS) if (ratio >= t - 1e-6) n++;
    return n;
  },

  // 物の点(ステージの pts が書かれていなければ、素材の基本の点 × 大きさの係数)
  pointsFor(specPts, matPts, maxDim) {
    if (specPts != null) return specPts;
    return matPts * sizeK(maxDim, CONFIG.SIZE_K);
  },
};
