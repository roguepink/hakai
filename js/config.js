// 設定(設計書 9-3)。数字を変えたら docs/design.md の同じ表も直す。
export const CONFIG = {
  W: 390, H: 780, DT: 1 / 60,
  STAGE_TIME: 60, COUNTDOWN: 2.1, FINISH_LINGER: 1.2, PERFECT_LINGER: 2.0,
  // 撃つ
  SHOT_MIN_GAP: 0.03, SWIPE_GAP_MS: 0.08, SWIPE_GAP_PX: 24, SHOTS_PER_SEC_MAX: 20, SNAP_PX: 14,
  TRACER_SEC: 0.06, RECOIL_PX: 12, RECOIL_SEC: 0.08, CAM_KICK_DEG: 0.3, FOV_KICK_DEG: 1.5,
  // 揺れ・スロー
  SHAKE_SHOT: 0.15, SHAKE_BREAK: 0.3, SHAKE_BIG: 0.6, SHAKE_HUGE: 1.0, SHAKE_MAX: 1.2, SHAKE_WEAK: 0.4,
  HITSTOP_BIG: 0.05, HITSTOP_PERFECT: 0.3, BIG_PTS: 300,
  SLOWMO_SCALE: 0.3, SLOWMO_SEC: 0.6, SLOWMO_LONG: 1.2, SLOWMO_COOLDOWN: 6,
  // 点数
  COMBO_WINDOW: 1.2, COMBO_STEP: 0.1, COMBO_MAX: 3.0, CHAIN_MUL: 1.5,
  SIZE_K: [[0.4, 1], [1.2, 2], [2.5, 4]], PERFECT_PER_SEC: 100,
  BONUS: { strike: 500, wreck: 1000, chandelier: 1000, shakudama: 2000, collapse: 200, explode: 100, multi10: 300 },
  STARS: [0.20, 0.38, 0.55],   // v2: 1分で 20%・38%・55%(全部かたまりで壊すので 100% は届かない)
  // 固さの上乗せ(2発以上かかる物だけ。1発で壊れる小物はそのまま)。素材ごと
  // かたさの上限(2026-12-19 2回目: かたさの上乗せ HP_MUL・tough はやめた。時間は「おかわり」(stage.waves)で延ばす)
  //   ふつうの物は 3発まで、大物(最長辺 HP_BIG_DIM 以上)でも 4発まで。尺玉など ステージで hp を書いた物は そのまま
  MIN_HALF_TAN: 0.39,   // 横の視野の最小(半分の tan)。縦長のスマホでも 7m 先の左右 ±2.8m が映る(engine._fitFov)
  HP_CAP: 3, HP_CAP_BIG: 4, HP_BIG_DIM: 1.0,
  HP_BASE: 1.4,   // 全体の固さ(2026-12-21: 少しだけ。旧版で2.5倍にしたら「固くて壊れない」で点が下がった。長さは 合格後も こわし続けられる・物の数・時間で取る)
  // 1発で壊れていた大きい物(ガラス壁・テレビ・ギターなど 最長辺 BIG_ONE_DIM 以上)は 2発: 1発目で ひび → 2発目で粉々
  BIG_ONE_DIM: 0.45, BIG_ONE_MATS: { glass: 1, wood: 1, inst: 1, metal: 1, soft: 1 },
  // 巻きこみ
  DROP_GRAVITY: 9.8, DROP_MAX: 6, FALL_BREAK_DAMAGE: 1, ROLL_SPEED: 6, ROLL_FRICTION: 2.0,
  // 破片・粒(画質ごとは QUALITY)
  DEBRIS_GRAVITY: 12.7, DEBRIS_BOUNCE: 0.3, DEBRIS_FRICTION: 0.6, DEBRIS_PER_FRAME: 80, DEBRIS_LIFE: [1.5, 2.5],
  // 音
  VOICES_MAX: 16, SHOT_VOICES: 4, MERGE_WINDOW: 0.1, BGM_VOL: 0.35, BGM_DUCK: 0.6, DUCK_SEC: 0.4, SFX_VOL: 0.8,
  // 画質
  AUTO_Q_MEASURE_SEC: 2, AUTO_Q_DOWN_MS: 33, AUTO_Q_RECHECK_SEC: 5, AUTO_Q_RECHECK_MS: 40,
  // 記録
  KEYS: { best: 'hakai-best', stars: 'hakai-stars', opened: 'hakai-opened', last: 'hakai-last',
          sound: 'hakai-sound', shake: 'hakai-shake', quality: 'hakai-quality', hint: 'hakai-hint' },
  // 共通のカメラ(ステージで上書きできる)
  CAMERA: { pos: [0, 1.8, 0.4], look: [0, 0.75, -7], fov: 66 },
  // 自動プレイ(確認用 #auto): 1秒 6発
  AUTO_SHOTS_PER_SEC: 6,
};

export const QUALITY = {
  high: { pixelRatio: 2,   debris: 600, sparks: 300, shadows: true,  glassAlpha: true,  tracer: true,  fwParticles: 400, antialias: true  },
  mid:  { pixelRatio: 1.5, debris: 400, sparks: 200, shadows: true,  glassAlpha: true,  tracer: true,  fwParticles: 300, antialias: false },
  low:  { pixelRatio: 1,   debris: 200, sparks: 100, shadows: false, glassAlpha: false, tracer: false, fwParticles: 200, antialias: false },
};

// アドレスの印(#play&stage=2&auto&q=low)を読む
export const HASH = (() => {
  const m = new Map();
  const h = (location.hash || '').replace(/^#/, '');
  for (const part of h.split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    if (i < 0) m.set(part, true); else m.set(part.slice(0, i), part.slice(i + 1));
  }
  return m;
})();
export const hashValue = (k) => { const v = HASH.get(k); return v === true ? '' : (v || ''); };
