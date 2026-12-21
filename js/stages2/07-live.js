// 7面「ライブハウス」(v2・エリア5つ)。客席から見たステージ → ステージ裏の機材部屋 → ふり返ると バーと物販
//   → 機材部屋の 右の壁の向こうの 録音スタジオ → スタジオの奥の クラブのフロア(さいご)。
//   エリア1: 立ち飲みテーブル → ミラーボール → 柵 → ステージ
//   ステージ: 積み上げた大きなスピーカー・ドラムセット・グランドピアノ・アンプ・マイク・鉄骨のトラスと色つきのライト・LED の壁
//   見せ場: 前のトラス(ライト5つ)は 左右のスピーカーの山の てっぺんに 乗っている。山を くずすと トラスが ライトごと 落ちる
//   物の名前は lv_ で始める(ほかの面の物と ぶつからないように)。人は出さない。
const BLACK = 0x161618, ST = 0.9;   // ST = ステージの高さ
const pickc = (a, i) => a[((i % a.length) + a.length) % a.length];
const LIGHTS = [0xff3fa0, 0x3fb8ff, 0xffc040, 0x8a5cff, 0x40ffb0, 0xff5a3a];

// 立てた円(x-y の面)= 八角形の板。上下 3本の帯(点々の升目にしない)。cy = まん中の高さ、cz = 厚みのまん中、d = 厚さ
function discV(K, P, B, cx, cy, cz, r, d, mat, col) {
  for (const [yc, bh, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, cy + yc * r - bh * r / 2, cz, w, bh * r + 0.002, d, mat, col, [w > 0.7 ? w / 2 : w, bh * r + 0.002, d]);
  }
}
// 寝かせた円(x-z の面)= 八角形の板。奥行きに 3本の帯。y0 = 下の高さ
function disk(K, P, B, cx, y0, cz, r, h, mat, col) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, [w > 0.7 ? w / 2 : w, h, bw * r + 0.002]);
  }
}

// rails = 下の段との間に 細い鉄の脚(左右に1本ずつ・高さ RH)をはさむ。片方の脚を 2〜3発で 折ると 上が ぜんぶ 倒れる
const RH = 0.05;
function spk(K, P, rails) {
  const w = 1.1, h = 0.88, d = 0.7, B = K.body('speaker', { snd: 'speaker_blow', landSnd: 'heavy_land' }), y = rails ? RH : 0;
  if (rails) for (const x of [-0.4, 0.4]) P.b(B, x, 0, 0, 0.07, RH + 0.012, 0.6, 'metal', 0x6a6e74, 1);
  P.b(B, 0, y, 0, w, h, d, 'wood', BLACK, [0.275, 0.293, 0.35]);
  for (const x of [-0.27, 0.27]) {   // ゴムのふち → 金属のコーン → まん中の ふた
    discV(K, P, B, x, y + h / 2, d / 2 + 0.015, 0.24, 0.03, 'rubber', 0x232326);
    discV(K, P, B, x, y + h / 2, d / 2 + 0.04, 0.16, 0.02, 'metal', 0x3a3b40);
    P.b(B, x, y + h / 2 - 0.05, d / 2 + 0.06, 0.1, 0.1, 0.02, 'metal', 0x55565c, 1);
  }
  for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const yy of [0, h - 0.08]) P.b(B, x, y + yy, d / 2 + 0.02, 0.08, 0.08, 0.04, 'chrome', 0xb8bcc2, 1);
}

export default {
  id: 'v2-live', no: 7,
  title: 'ライブハウス', sub: 'ステージ → 機材部屋 → バー → 録音スタジオ → クラブ',
  color: '#5a2a6a', minLight: 0.62, hp: 1.36, backdrop: 'night',
  starTime: 15,
  camera: { pos: [0, 1.85, -5.4], look: [0, 1.85, -11], fov: 68 },   // 前に出て 少し下を向く(床だけの所を へらす)
  light: { sky: '#8a7ac0', ground: '#3a2c44', skyPower: 1.45, sunPower: 0.0, bg: '#141c3a',   // 空は 濃い紺の 夜景(まっ黒に しない)
    points: [{ pos: [0, 3.2, -8.2], color: '#ffd0e8', power: 30, distance: 10 }, { pos: [0, 3.4, -4.4], color: '#b0a4ff', power: 16, distance: 10 }] },
  spot: { pos: [0, 4.3, -4.6], target: [0, 0.8, -10.8], power: 100, angle: 0.95 },
  blast: 0.52,
  bgm: { tempo: 128, key: 'E', mood: 'drive' },
  props: {
    // ステージの台(黒い木)+ 前の幕 + 光る縁
    lv_stage(K, P, o) {
      const S = K.body('stage');
      P.b(S, 0, 0, 0, 7.2, ST, 5.0, 'wood', 0x2a2420, [0.6, 0.45, 0.5]);
      const F = K.body('skirt', { stick: true });
      P.b(F, 0, 0, 2.515, 7.2, ST - 0.05, 0.03, 'fabric', 0x2c1f40, [0.6, 0.45, 0.03]);   // 前の幕(こい むらさき)
      for (const [yy, c] of [[0.1, 0x3fe0ff], [ST * 0.55, 0xff3fa0]]) P.b(F, 0, yy, 2.535, 7.2, 0.035, 0.02, 'led', c, [0.6, 0.035, 0.02]);   // 光る線 2本(床の近くが まっ暗に ならない)
      for (let k = 0; k < 9; k++) P.b(F, -3.2 + k * 0.8, 0.18, 2.535, 0.05, ST * 0.55 - 0.2, 0.02, 'chrome', 0x8a8c94, [0.05, 0.3, 0.02]);   // 銀の たての 線
      const L = K.body('edge', { stick: true, lamp: true });
      P.b(L, 0, ST - 0.05, 2.515, 7.2, 0.05, 0.03, 'led', 0x4a9aff, [0.6, 0.05, 0.03]);
    },
    // 大きなスピーカー1台(黒い箱+スピーカーの丸 2つ)
    lv_spk(K, P) { spk(K, P); },
    // スピーカーの山: 3段 + 上にラッパの箱。2段目から上は 細い鉄の脚2本で 下の段に 乗る(どこかの脚を折ると 上が ぜんぶ 倒れる)
    //   山の高さ = 0.88×3 + RH×3 + 0.2 = 2.99
    lv_stack(K, P, o, x, z, r) {
      for (let i = 0; i < 3; i++) spk(K, K.at(x, z, r, ST + i * (0.88 + RH) - (i ? RH : 0)), i > 0);
      const H = K.body('horn', { snd: 'speaker_blow', landSnd: 'heavy_land' }), hy = 3 * 0.88 + 2 * RH;
      for (const x of [-0.4, 0.4]) P.b(H, x, hy, 0, 0.07, RH + 0.012, 0.6, 'metal', 0x6a6e74, 1);
      P.b(H, 0, hy + RH, 0, 1.1, 0.2, 0.7, 'wood', BLACK, [0.275, 0.2, 0.35]);
      P.b(H, 0, hy + RH + 0.03, 0.37, 0.8, 0.14, 0.04, 'metal', 0x2a2b30, [0.2, 0.14, 0.04]);
      P.b(H, 0, hy + RH + 0.06, 0.41, 0.5, 0.08, 0.04, 'metal', 0x111114, [0.25, 0.08, 0.04]);
    },
    // ドラムセット(台の上)
    lv_drums(K, P, o) {
      const R = K.body('riser'); P.b(R, 0, 0, 0, 2.2, 0.35, 1.8, 'wood', 0x1c1c1e, [0.44, 0.35, 0.45]);
      P.b(R, 0, 0.35, 0, 2.2, 0.02, 1.8, 'fabric', 0x4a1a20, [0.44, 0.02, 0.45]);
      const Y = 0.37, red = 0x9a1c28, head = 0xe8e4dc;
      const BD = K.body('bassdrum', { snd: 'drums' });
      discV(K, P, BD, 0, Y + 0.38, 0.3, 0.38, 0.45, 'paint', red);                 // 胴(赤)
      discV(K, P, BD, 0, Y + 0.38, 0.535, 0.32, 0.02, 'plastic', head);           // 前の皮(白)
      P.b(BD, 0, Y + 0.18, 0.55, 0.16, 0.1, 0.01, 'plastic', 0x111114, 1);         // 前の皮の 穴(黒)
      for (const x of [-0.12, 0.12]) {
        const T = K.body('tom', { snd: 'drums' });
        P.b(T, x, Y + 0.76, 0.3, 0.24, 0.17, 0.24, 'paint', red, [0.12, 0.17, 0.12]);
        P.b(T, x, Y + 0.93, 0.3, 0.24, 0.02, 0.24, 'plastic', head, [0.12, 0.02, 0.12]);
      }
      const SN = K.body('snare', { snd: 'drums' });
      P.b(SN, -0.56, Y, 0.28, 0.03, 0.5, 0.03, 'chrome', 0xc8cbd0, [0.03, 0.25, 0.03]);
      P.b(SN, -0.56, Y + 0.5, 0.28, 0.34, 0.13, 0.34, 'chrome', 0xc8cbd0, [0.17, 0.13, 0.17]);
      P.b(SN, -0.56, Y + 0.63, 0.28, 0.34, 0.02, 0.34, 'plastic', head, [0.17, 0.02, 0.17]);
      const FT = K.body('floortom', { snd: 'drums' });
      for (const [x, z] of [[0.45, 0.05], [0.75, 0.05], [0.6, 0.35]]) P.b(FT, x, Y, z, 0.03, 0.14, 0.03, 'chrome', 0xc8cbd0, 1);
      P.b(FT, 0.6, Y + 0.14, 0.2, 0.42, 0.4, 0.42, 'paint', red, [0.21, 0.2, 0.21]);
      P.b(FT, 0.6, Y + 0.54, 0.2, 0.42, 0.02, 0.42, 'plastic', head, [0.21, 0.02, 0.21]);
      // シンバル(銀の棒の上に金の円)
      for (const [x, z, h, r] of [[-0.88, 0.4, 0.86, 0.18], [-0.5, -0.12, 1.28, 0.22], [0.9, -0.1, 1.16, 0.25], [0.35, -0.35, 1.36, 0.2]]) {
        const C = K.body('cymbal', { snd: 'gold_clang' });
        P.b(C, x, Y, z, 0.24, 0.02, 0.24, 'metal', 0x2a2b30, [0.12, 0.02, 0.12]);
        P.b(C, x, Y + 0.02, z, 0.03, h - 0.02, 0.03, 'chrome', 0xc8cbd0, [0.03, h / 3, 0.03]);
        disk(K, P, C, x, Y + h, z, r, 0.025, 'gold', 0xd0a640);
      }
      const TH = K.body('throne'); P.b(TH, 0, Y, -0.5, 0.03, 0.48, 0.03, 'chrome', 0xc8cbd0, [0.03, 0.24, 0.03]);
      disk(K, P, TH, 0, Y + 0.48, -0.5, 0.2, 0.08, 'fabric', 0x111114);
    },
    // グランドピアノ(黒・ふたは閉じて 譜面台を立てる)。正面(けんばん)が +z
    lv_piano(K, P, o) {
      const B = K.body('piano', { snd: 'piano' }), pk = 0x0b0b0d;
      for (const [x, z] of [[-0.6, 0.62], [0.6, 0.62], [-0.38, -1.4]]) P.b(B, x, 0, z, 0.12, 0.6, 0.12, 'paint', pk, [0.12, 0.3, 0.12]);
      const re = [0.75, 0.75, 0.73, 0.68, 0.58, 0.46, 0.32, 0.18, 0.04, -0.1], le = [-0.75, -0.75, -0.75, -0.75, -0.75, -0.75, -0.75, -0.74, -0.7, -0.62];
      for (let k = 0; k < re.length; k++) {
        const z1 = 0.9 - 0.26 * k, z0 = z1 - 0.26, w = re[k] - le[k], cx = (re[k] + le[k]) / 2;
        P.b(B, cx, 0.6, (z0 + z1) / 2, w, 0.32, 0.26, 'paint', pk, [0.25, 0.16, 0.26]);
        P.b(B, cx, 0.92, (z0 + z1) / 2, w, 0.03, 0.26, 'paint', 0x141416, [0.25, 0.03, 0.26]);
      }
      P.b(B, 0, 0.6, 1.05, 1.5, 0.12, 0.3, 'paint', pk, [0.25, 0.12, 0.3]);          // けんばんの台
      P.b(B, 0, 0.72, 1.06, 1.32, 0.03, 0.26, 'plastic', 0xf2efe6, [0.11, 0.03, 0.26]);   // 白いけん
      for (let k = 0; k < 12; k++) for (const dx of [-0.027, 0.027]) { if ((k * 2 + (dx > 0)) % 5 === 2) continue; P.b(B, -0.605 + k * 0.11 + dx, 0.75, 1.0, 0.03, 0.02, 0.14, 'plastic', 0x101012, 1); }
      for (const x of [-0.72, 0.72]) P.b(B, x, 0.72, 1.06, 0.06, 0.08, 0.26, 'paint', pk, 1);
      P.b(B, 0, 0.95, 0.62, 0.8, 0.32, 0.03, 'paint', pk, [0.2, 0.16, 0.03]);         // 譜面台
      P.b(B, 0, 0.95, 0.66, 0.8, 0.03, 0.05, 'paint', pk, [0.2, 0.03, 0.05]);
      P.b(B, 0, 0.98, 0.64, 0.5, 0.26, 0.005, 'paper', 0xf1ede2, [0.25, 0.13, 0.005]);
      P.b(B, 0, 0, 0.72, 0.16, 0.6, 0.06, 'paint', pk, [0.16, 0.3, 0.06]);           // ペダルの柱
      for (const x of [-0.05, 0, 0.05]) P.b(B, x, 0.04, 0.78, 0.03, 0.02, 0.08, 'gold', 0xd0a640, 1);
      const BN = K.body('piano-bench');
      for (const x of [-0.34, 0.34]) for (const z of [1.48, 1.72]) P.b(BN, x, 0, z, 0.05, 0.45, 0.05, 'paint', pk, [0.05, 0.225, 0.05]);
      P.b(BN, 0, 0.45, 1.6, 0.8, 0.08, 0.34, 'fabric', 0x111114, [0.2, 0.08, 0.17]);
    },
    // ギターのアンプ
    lv_amp(K, P, o) {
      const A = K.body('amp', { snd: 'speaker_blow' });
      P.b(A, 0, 0, 0, 0.72, 0.56, 0.3, 'plastic', 0x19191b, [0.18, 0.28, 0.3]);
      P.b(A, 0, 0.06, 0.155, 0.62, 0.38, 0.01, 'fabric', 0x4c443a, [0.155, 0.19, 0.01]);
      P.b(A, 0, 0.46, 0.155, 0.64, 0.07, 0.01, 'chrome', 0xc0c3c8, [0.16, 0.07, 0.01]);
      for (let i = 0; i < 6; i++) P.b(A, -0.25 + i * 0.1, 0.48, 0.17, 0.03, 0.03, 0.02, 'plastic', 0x0b0b0c, 1);
      P.b(A, 0.27, 0.48, 0.17, 0.02, 0.02, 0.02, 'led', 0xff4030, 1);
      P.b(A, 0, 0.56, 0, 0.22, 0.03, 0.04, 'rubber', 0x0b0b0c, 1);
    },
    // ベースのアンプ(箱+頭)
    lv_bass(K, P, o) {
      const C = K.body('bass-cab', { snd: 'speaker_blow' });
      P.b(C, 0, 0, 0, 0.66, 1.1, 0.45, 'wood', BLACK, [0.22, 0.275, 0.45]);
      for (const x of [-0.16, 0.16]) for (const y of [0.3, 0.75]) discV(K, P, C, x, y, 0.245, 0.13, 0.04, 'metal', 0x34353a);
      const H = K.body('bass-head');
      P.b(H, 0, 1.1, 0, 0.66, 0.24, 0.4, 'metal', 0x26272b, [0.22, 0.24, 0.4]);
      P.b(H, 0, 1.13, 0.205, 0.6, 0.16, 0.01, 'chrome', 0xb9bcc2, [0.2, 0.16, 0.01]);
      for (let i = 0; i < 5; i++) P.b(H, -0.22 + i * 0.09, 1.2, 0.215, 0.03, 0.03, 0.02, 'plastic', 0x0b0b0c, 1);
      P.b(H, 0.26, 1.18, 0.215, 0.03, 0.03, 0.02, 'led', 0x40a0ff, 1);
    },
    // マイクスタンド
    lv_mic(K, P, o) {
      const M = K.body('mic');
      P.b(M, 0, 0, 0, 0.3, 0.03, 0.3, 'metal', 0x1c1c1f, [0.15, 0.03, 0.15]);
      P.b(M, 0, 0.03, 0, 0.03, 1.38, 0.03, 'chrome', 0xc0c3c8, [0.03, 0.23, 0.03]);
      P.b(M, 0, 1.41, 0.12, 0.03, 0.03, 0.27, 'chrome', 0xc0c3c8, [0.03, 0.03, 0.135]);
      P.b(M, 0, 1.44, 0.22, 0.05, 0.05, 0.16, 'metal', 0x222226, 1);
      P.b(M, 0, 1.44, 0.32, 0.07, 0.07, 0.06, 'metal', 0x8a8c90, 1);
    },
    // 足もとのモニター(くさび形)
    lv_wedge(K, P, o) {
      const W = K.body('wedge', { snd: 'speaker_blow' });
      P.b(W, 0, 0, 0, 0.62, 0.2, 0.46, 'wood', BLACK, [0.31, 0.2, 0.23]);
      P.b(W, 0, 0.2, -0.1, 0.62, 0.16, 0.26, 'wood', BLACK, [0.31, 0.16, 0.26]);
      P.b(W, 0, 0.2, 0.06, 0.56, 0.06, 0.06, 'metal', 0x2c2d32, [0.28, 0.06, 0.06]);
      P.b(W, 0, 0.26, 0.0, 0.56, 0.06, 0.06, 'metal', 0x2c2d32, [0.28, 0.06, 0.06]);
    },
    // 鉄骨のトラス(横長)。o.hang = 天井から鎖でつるす(鎖の x の位置)
    lv_truss(K, P, o) {
      const w = o.w, y0 = o.y0, T = K.body('truss', o.hang ? { stick: true, landSnd: 'heavy_land' } : { landSnd: 'heavy_land' }), m = 'metal', c = 0x8f949a;
      for (const z of [-0.13, 0.13]) for (const y of [y0, y0 + 0.26]) P.b(T, 0, y, z, w, 0.04, 0.04, m, c, [0.4, 0.04, 0.04]);
      for (let x = -w / 2 + 0.1; x < w / 2; x += 0.5) {
        for (const z of [-0.13, 0.13]) P.b(T, x, y0 + 0.04, z, 0.03, 0.22, 0.03, m, c, 1);
        for (const y of [y0, y0 + 0.26]) P.b(T, x, y, 0, 0.03, 0.04, 0.22, m, c, 1);
      }
      if (o.hang) for (const x of o.hang) {
        const xx = -w / 2 + 0.1 + Math.round((x + w / 2 - 0.1) / 0.5) * 0.5;
        P.b(T, xx, y0 + 0.3, 0, 0.05, 4.5 - (y0 + 0.3), 0.05, m, 0x3a3b40, [0.05, 0.2, 0.05]);
        P.b(T, xx, y0 + 0.5, 0, 0.16, 0.2, 0.16, m, 0x1e1f22, [0.16, 0.2, 0.16]);   // 巻き上げ機
      }
      // 色つきのライト(トラスの下にぶら下がる)
      (o.lights || []).forEach(([x, z, face], i) => {
        const L = K.body('par', { stick: true, lamp: true }), col = pickc(LIGHTS, i + (o.ci || 0));
        P.b(L, x, y0 - 0.06, z, 0.03, 0.06, 0.03, m, 0x1e1f22, 1);
        P.b(L, x, y0 - 0.34, z, 0.22, 0.28, 0.22, m, 0x16161a, [0.22, 0.14, 0.22]);
        if (face) P.b(L, x, y0 - 0.32, z + 0.12, 0.18, 0.2, 0.02, 'lamp', col, 1);
        else P.b(L, x, y0 - 0.36, z, 0.18, 0.02, 0.18, 'lamp', col, 1);
      });
    },
    // トラスの塔(ステージの上に立つ)
    lv_ttower(K, P, o) {
      const T = K.body('ttower'), h = o.h, m = 'metal', c = 0x8f949a;
      P.b(T, 0, 0, 0, 0.44, 0.03, 0.44, m, 0x2a2b30, [0.22, 0.03, 0.22]);
      for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) P.b(T, x, 0.03, z, 0.04, h - 0.03, 0.04, m, c, [0.04, 0.3, 0.04]);
      for (let y = 0.4; y < h - 0.2; y += 0.5) { for (const z of [-0.13, 0.13]) P.b(T, 0, y, z, 0.22, 0.03, 0.03, m, c, 1); for (const x of [-0.13, 0.13]) P.b(T, x, y, 0, 0.03, 0.03, 0.22, m, c, 1); }
    },
    // LED の壁(奥の壁に貼る)。大きな パネル(上ほど 明るい青)の前に、大きな 八角形の模様(ピンク → むらさき → 白)
    lv_led(K, P, o) {
      const F = K.body('ledwall', { stick: true, lamp: true }), w = o.w, h = o.h, c = 0.5;
      P.b(F, 0, 0, -0.02, w + 0.1, h + 0.1, 0.04, 'metal', 0x0e0e10, [0.5, 0.5, 0.04]);
      const nx = Math.round(w / c), ny = Math.round(h / (c * 0.9));
      for (let j = 0; j < ny; j++) {
        const col = [0x1a2470, 0x22308a, 0x2a3ca0, 0x3448b8, 0x3a58cc][Math.min(4, j)];
        P.b(F, 0, 0.05 + j * h / ny, 0.01, w, h / ny - 0.012, 0.02, 'screen', col, [w / nx, h / ny, 0.02]);
      }
      const cy = 0.05 + h * 0.55;
      discV(K, P, F, 0, cy, 0.03, 0.95, 0.02, 'screen', 0x9a4cff);
      discV(K, P, F, 0, cy, 0.05, 0.66, 0.02, 'screen', 0xff4fae);
      discV(K, P, F, 0, cy, 0.07, 0.3, 0.02, 'screen', 0xfff0f8);
      P.b(F, 0, 0.05, 0.03, w, 0.08, 0.02, 'screen', 0x3fb8ff, [0.5, 0.08, 0.02]);
      P.b(F, 0, h - 0.03, 0.03, w, 0.08, 0.02, 'screen', 0x3fb8ff, [0.5, 0.08, 0.02]);
    },
    // 黒い幕(ひだ)。奥の壁に貼る
    lv_curtain(K, P, o) {
      const C = K.body('curtain', { stick: true }), w = o.w, h = o.h, n = Math.round(w / 0.3);
      for (let i = 0; i < n; i++) P.b(C, -w / 2 + (i + 0.5) * w / n, 0, i % 2 ? 0.03 : 0.06, w / n, h, i % 2 ? 0.06 : 0.12, 'fabric', i % 2 ? 0x141218 : 0x1c1820, [w / n, h / 6, 0.12]);
    },
    // ミラーボール(太い くさり1本でつるす)。うすい輪切りを 9枚 積んだ 丸(鏡の面が 帯ごとに 光る)
    //   くさりは 切れ目のない 1つのかたまり(細かく切ると 1発目で 落ちてしまう)。落ちると「くずれた!」になる大きさ
    lv_ball(K, P, o) {
      const B = K.body('mirrorball', { stick: true, landSnd: 'glass_big' }), r = 0.32, cy = o.cy, n = 9;
      P.b(B, 0, cy + r - 0.012, 0, 0.06, 4.5 - cy - r + 0.012, 0.06, 'chrome', 0x9a9ca2, 1);
      P.b(B, 0, cy + r - 0.02, 0, 0.12, 0.06, 0.12, 'chrome', 0xb8bcc2, 1);   // 金具
      for (let i = 0; i < n; i++) {
        const t = -1 + (i + 0.5) * 2 / n, rr = r * Math.sqrt(1 - t * t) * 1.04;
        disk(K, P, B, 0, cy - r + i * 2 * r / n, 0, rr, 2 * r / n, 'chrome', i % 2 ? 0xf4f6fa : 0xdde2ec);
      }
    },
    // 前の柵(1枚)
    lv_barr(K, P, o) {
      const B = K.body('barrier'), w = o.w || 1.2, m = 'metal', c = 0x9aa0a6, H = o.h || 1.12;   // H = 高さ(手前を ふさがないよう 低くできる)
      for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) { P.b(B, x, 0, 0.1, 0.06, 0.03, 0.7, m, 0x6a6e74, [0.06, 0.03, 0.35]); P.b(B, x, 0.03, 0, 0.05, H, 0.05, m, c, [0.05, H / 4, 0.05]); }
      P.b(B, 0, H + 0.03, 0, w, 0.05, 0.06, m, c, [0.3, 0.05, 0.06]);
      P.b(B, 0, 0.12, 0, w - 0.1, 0.04, 0.04, m, c, [0.3, 0.04, 0.04]);
      P.b(B, 0, 0.16, 0, w - 0.1, H - 0.13, 0.02, m, 0x7a8086, [0.275, (H - 0.13) / 4, 0.02]);
    },
    // 立ち飲みのテーブル(丸い天板+コップ)
    lv_htable(K, P, o) {
      const T = K.body('htable');
      P.b(T, 0, 0, 0, 0.44, 0.03, 0.44, 'metal', 0x2a2b30, [0.22, 0.03, 0.22]);
      P.b(T, 0, 0.03, 0, 0.06, 1.02, 0.06, 'chrome', 0xb9bcc2, [0.06, 0.255, 0.06]);
      disk(K, P, T, 0, 1.05, 0, 0.34, 0.05, 'wood', 0x2b2622);
      (o.cups || [[-0.12, 0.05, 0], [0.1, -0.08, 1], [0.05, 0.14, 2]]).forEach(([x, z, k]) => {
        const C = K.body('cup');
        if (k === 1) { P.b(C, x, 1.1, z, 0.06, 0.16, 0.06, 'bottle', 0x6a3a12, 1); P.b(C, x, 1.26, z, 0.025, 0.07, 0.025, 'bottle', 0x6a3a12, 1); }
        else P.b(C, x, 1.1, z, 0.08, 0.13, 0.08, 'plastic', k === 2 ? 0xd8333a : 0xe8e6e0, 1);
      });
    },
    // 客席のうしろ(カメラの うしろ)の 足もとの明かり。壊れない明かり(画面には うつらない・割合に数えない)。
    //   ステージの照明を ぜんぶ壊しても 部屋が まっ暗に ならないように
    lv_house(K, P, o) {
      const L = K.body('lv_house', { cnt: false, lamp: true });
      for (let x = -3.4; x < 3.41; x += 0.4) P.b(L, x, 0, 0, 0.3, 0.06, 0.12, 'lamp', 0xffd8a0, 1);
    },
    // 柱のポスター(色の模様・字なし)。柱の面に貼る
    lv_poster(K, P, o) {
      const S = K.body('poster', { stick: true }), k = o.k || 0, pal = [[0xff3fa0, 0x1a1a3a, 0xffd040], [0x3fb8ff, 0x101018, 0xff5a3a], [0xe8e4da, 0x8a2aff, 0x101010]][k % 3];
      P.b(S, 0, 0, 0.005, 0.46, 0.64, 0.01, 'paper', pal[0], [0.23, 0.32, 0.01]);
      P.b(S, 0, 0.32, 0.0125, 0.34, 0.22, 0.005, 'paper', pal[1], [0.17, 0.22, 0.005]);
      P.b(S, -0.08, 0.08, 0.0125, 0.18, 0.16, 0.005, 'paper', pal[2], 1);
    },
    // ===== ステージ裏の機材部屋(エリア2) =====
    // 機材ケースの山(黒い箱+銀のふち+角の金具。いちばん下は車つき)。o.s = [[w,h,d,色], …] 下から
    lv_fstack(K, P, o) {
      let y = 0;
      (o.s || [[1.0, 0.7, 0.6, 0x1a1a1c], [0.9, 0.55, 0.55, 0x22242a], [0.7, 0.45, 0.5, 0x1a1a1c]]).forEach(([w, h, d, col], i) => {
        const B = K.body('flightcase', { snd: 'wood', landSnd: 'heavy_land' }), f = d / 2 + 0.0075;
        if (i === 0) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(B, sx * (w / 2 - 0.07), 0, sz * (d / 2 - 0.07), 0.09, 0.1, 0.09, 'rubber', 0x0e0e10, 1); y = 0.1; }
        P.b(B, 0, y, 0, w, h, d, 'wood', col, [w / 3, h / 2, d / 2]);
        P.b(B, 0, y + 0.005, f, w, 0.04, 0.015, 'chrome', 0xb8bcc2, [w / 3, 0.04, 0.015]);
        P.b(B, 0, y + h - 0.045, f, w, 0.04, 0.015, 'chrome', 0xb8bcc2, [w / 3, 0.04, 0.015]);
        for (const sx of [-1, 1]) {
          P.b(B, sx * (w / 2 - 0.02), y + 0.045, f, 0.04, h - 0.09, 0.015, 'chrome', 0xb8bcc2, [0.04, h / 2, 0.015]);
          for (const yy of [y, y + h - 0.07]) P.b(B, sx * (w / 2 - 0.035), yy, d / 2 + 0.015, 0.07, 0.07, 0.03, 'chrome', 0xd0d4da, 1);
          P.b(B, sx * w * 0.24, y + h / 2 - 0.04, d / 2 + 0.01, 0.1, 0.08, 0.02, 'metal', 0x2a2a2e, 1);
        }
        P.b(B, -w * 0.1, y + h * 0.62, f, 0.26, 0.07, 0.015, 'paper', pickc([0xffd040, 0xff3fa0, 0x3fb8ff], i + (o.c || 0)), 1);   // 色テープ
        y += h;
      });
    },
    // ギターのスタンド(4本)。ギターは 台に立ち、首を 上の棒に かける
    lv_guitars(K, P, o) {
      const R = K.body('guitar-rack', { snd: 'metal' }), m = 'metal', c = 0x2a2b30, w = 1.3;
      P.b(R, 0, 0, 0, w, 0.06, 0.5, m, c, [0.33, 0.06, 0.25]);
      for (const sx of [-1, 1]) P.b(R, sx * (w / 2 - 0.03), 0.06, -0.18, 0.05, 0.86, 0.05, m, c, [0.05, 0.29, 0.05]);
      P.b(R, 0, 0.92, -0.18, w, 0.05, 0.06, m, c, [0.33, 0.05, 0.06]);
      [[0xb8302a, 0xf0ece2], [0x111114, 0xe8e6e0], [0xe8e2d4, 0x1a1a1a], [0x2a5ab0, 0xf0ece2]].forEach(([bc, pg], i) => {
        const G = K.body('guitar', { snd: 'wood' }), x = -0.45 + i * 0.3;
        P.b(G, x, 0.06, -0.02, 0.27, 0.26, 0.07, 'paint', bc, [0.135, 0.13, 0.07]);    // 下のふくらみ
        P.b(G, x, 0.32, -0.02, 0.2, 0.08, 0.07, 'paint', bc, 1);                       // くびれ
        P.b(G, x, 0.4, -0.02, 0.23, 0.14, 0.07, 'paint', bc, [0.23, 0.14, 0.07]);      // 上のふくらみ
        P.b(G, x - 0.03, 0.16, 0.0225, 0.1, 0.24, 0.015, 'plastic', pg, 1);            // ピックガード
        P.b(G, x + 0.07, 0.12, 0.0225, 0.03, 0.03, 0.015, 'chrome', 0xc0c3c8, 1);
        P.b(G, x, 0.54, -0.035, 0.055, 0.42, 0.04, 'wood', 0x5a3a1e, [0.055, 0.21, 0.04]);   // 首(上の棒に かかる)
        P.b(G, x, 0.96, -0.035, 0.08, 0.14, 0.035, 'wood', 0x2a1a10, 1);               // 頭
      });
    },
    // 鏡の台(楽屋)。電球の わくつき の大きな鏡(壁に 貼りつく)。鏡は 1発で こなごなに 割れる
    lv_dresser(K, P, o) {
      const w = o.w || 2.4, C = K.body('dresser', { snd: 'wood' });
      P.b(C, 0, 0, 0, w, 0.76, 0.5, 'wood', 0xe8e4dc, [w / 6, 0.38, 0.5]);
      P.b(C, 0, 0.76, 0.02, w + 0.04, 0.04, 0.54, 'wood', 0x3a2a20, [w / 6, 0.04, 0.27]);
      for (let i = 0; i < 4; i++) P.b(C, -w / 2 + (i + 0.5) * w / 4, 0.32, 0.2575, 0.14, 0.03, 0.015, 'chrome', 0xc0c3c8, 1);   // 引き出しの取っ手
      const F = K.body('mirror-frame', { stick: true, snd: 'wood' });
      P.b(F, 0, 0.8, -0.235, w - 0.1, 1.3, 0.03, 'wood', 0x222024, [0.4, 0.43, 0.03]);
      const M = K.body('mirror', { stick: true, shatter: true, snd: 'glass_big' });
      P.b(M, 0, 0.95, -0.205, w - 0.4, 1.0, 0.03, 'chrome', 0xaab6c2, 9);
      const L = K.body('bulbs', { stick: true, lamp: true, snd: 'glass_small' });
      for (let i = 0; i < 9; i++) P.b(L, -(w - 0.3) / 2 + i * (w - 0.3) / 8, 2.0, -0.2, 0.08, 0.08, 0.04, 'lamp', 0xfff0c8, 1);
      for (const sx of [-1, 1]) for (let j = 0; j < 4; j++) P.b(L, sx * (w / 2 - 0.12), 1.0 + j * 0.27, -0.2, 0.08, 0.08, 0.04, 'lamp', 0xfff0c8, 1);
      [[-0.8, 0x2a2a2e, 0.18], [-0.65, 0xd83a6a, 0.12], [-0.5, 0xe8e4dc, 0.22], [0.4, 0x8a5cff, 0.14], [0.55, 0x111114, 0.1], [0.75, 0xffc040, 0.16]].forEach(([x, col, h]) => {
        const B = K.body('cosme', { snd: 'bottle_break' }); P.b(B, x, 0.8, 0.0, 0.07, h, 0.07, 'bottle', col, 1);
      });
      const T = K.body('towel', { snd: 'soft' }); P.b(T, 0.05, 0.8, 0.05, 0.4, 0.06, 0.3, 'fabric', 0xf0ece2, [0.2, 0.06, 0.3]);
    },
    // 衣装のハンガーラック(銀の棒+色の衣装)
    lv_costume(K, P, o) {
      const R = K.body('rack', { snd: 'metal' }), w = o.w || 1.4, m = 'chrome', c = 0xc0c3c8;
      for (const sx of [-1, 1]) { P.b(R, sx * w / 2, 0, 0, 0.06, 0.05, 0.5, m, c, [0.06, 0.05, 0.25]); P.b(R, sx * w / 2, 0.05, 0, 0.04, 1.55, 0.04, m, c, [0.04, 0.31, 0.04]); }
      P.b(R, 0, 1.6, 0, w + 0.04, 0.04, 0.04, m, c, [0.35, 0.04, 0.04]);
      const cols = [0xff3fa0, 0x111114, 0xe8c040, 0x3fb8ff, 0xb8302a, 0xe8e4dc, 0x8a5cff];
      const n = Math.floor((w - 0.1) / 0.17);
      for (let i = 0; i < n; i++) {
        const C = K.body('costume', { stick: true, snd: 'soft', landSnd: 'soft' }), x = -w / 2 + 0.12 + i * 0.17, col = cols[(i + (o.c || 0)) % cols.length], len = 0.75 + ((i * 37) % 5) * 0.08;
        P.b(C, x, 1.52, 0, 0.02, 0.1, 0.04, 'metal', 0x8a8c90, 1);   // ハンガーの かぎ
        P.b(C, x, 1.47, 0, 0.12, 0.05, 0.4, 'plastic', 0x2a2a2e, 1);  // ハンガー
        P.b(C, x, 1.47 - len, 0, 0.1, len, 0.44, 'fabric', col, [0.1, len / 3, 0.22]);
        if (i % 2) P.b(C, x, 1.12, 0, 0.12, 0.05, 0.46, 'gold', 0xd0a640, [0.12, 0.05, 0.23]);   // ひかる帯
      }
    },
    // ケーブルの巻き取り(オレンジ)
    lv_reel(K, P, o) {
      const B = K.body('reel', { snd: 'plastic' }), col = o.col || 0xe87a20;
      discV(K, P, B, 0, 0.3, 0.17, 0.3, 0.04, 'plastic', 0x1a1a1c);
      discV(K, P, B, 0, 0.3, -0.17, 0.3, 0.04, 'plastic', 0x1a1a1c);
      discV(K, P, B, 0, 0.3, 0, 0.24, 0.3, 'rubber', col);
      P.b(B, 0, 0.27, 0.19, 0.06, 0.06, 0.03, 'chrome', 0xc0c3c8, 1);
    },
    // 鉄の棚(アンプの頭・箱・ケーブルの束)
    lv_shelf(K, P, o) {
      const S = K.body('metal-shelf', { snd: 'metal' }), w = o.w || 1.6, d = 0.5, m = 'metal', c = 0x5a5e66;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(S, sx * (w / 2 - 0.025), 0, sz * (d / 2 - 0.025), 0.05, 2.1, 0.05, m, c, [0.05, 0.35, 0.05]);
      for (const y of [0.1, 0.75, 1.4, 2.05]) P.b(S, 0, y, 0, w, 0.04, d, m, 0x6a6e76, [w / 4, 0.04, d / 2]);
      const things = [[0.14, -0.4, 0.6, 0.24, 0x26272b], [0.14, 0.35, 0.5, 0.3, 0xd8c8a0], [0.79, -0.35, 0.6, 0.28, 0x1a1a1c], [0.79, 0.4, 0.4, 0.22, 0xe87a20], [1.44, -0.3, 0.7, 0.3, 0x2a2a2e], [1.44, 0.45, 0.4, 0.35, 0xc8a070]];
      things.forEach(([y, x, ww, hh, col]) => { const B = K.body('box', { snd: 'wood' }); P.b(B, x * w / 1.6, y, 0, ww, hh, 0.4, 'wood', col, [ww / 2, hh, 0.4]); if (col === 0x26272b || col === 0x1a1a1c) P.b(B, x * w / 1.6 + ww * 0.3, y + hh * 0.5, 0.2075, 0.04, 0.04, 0.015, 'led', 0x40ff80, 1); });
    },
    // ビールケースの山(色つきのプラスチック)
    lv_crates(K, P, o) {
      (o.c || [0xd83a3a, 0xffc040, 0xd83a3a, 0x3a8a3a]).forEach((col, i) => {
        const B = K.body('crate', { snd: 'plastic' }), y = i * 0.3;
        P.b(B, 0, y, 0, 0.6, 0.04, 0.4, 'plastic', col, [0.3, 0.04, 0.4]);
        for (const sz of [-1, 1]) P.b(B, 0, y + 0.04, sz * 0.18, 0.6, 0.26, 0.04, 'plastic', col, [0.3, 0.13, 0.04]);
        for (const sx of [-1, 1]) P.b(B, sx * 0.28, y + 0.04, 0, 0.04, 0.26, 0.32, 'plastic', col, [0.04, 0.13, 0.32]);
        for (const x of [-0.18, 0, 0.18]) P.b(B, x, y + 0.04, 0, 0.08, 0.2, 0.08, 'bottle', 0x6a3a12, 1);
      });
    },
    // ===== バーと物販(エリア3) =====
    // 酒だなの棚(壁に つく)。木の箱+鏡+3段の棚に 光るびん
    lv_backbar(K, P, o) {
      const w = o.w || 2.6, C = K.body('backbar-low', { snd: 'wood' });
      P.b(C, 0, 0, 0, w, 0.9, 0.5, 'wood', 0x2a1a12, [w / 6, 0.45, 0.5]);
      P.b(C, 0, 0.9, 0, w, 0.04, 0.5, 'wood', 0x4a2e1c, [w / 6, 0.04, 0.25]);
      const Bk = K.body('backbar', { stick: true, snd: 'wood' });
      P.b(Bk, 0, 0.94, -0.22, w, 1.7, 0.06, 'wood', 0x1a1410, [w / 6, 0.42, 0.06]);
      const M = K.body('bar-mirror', { stick: true, shatter: true, snd: 'glass_big' });
      P.b(M, 0, 1.02, -0.175, w - 0.2, 1.5, 0.03, 'chrome', 0x7a8a9a, 9);
      [1.12, 1.6, 2.08].forEach((y, k) => {
        const S = K.body('bar-shelf', { stick: true, snd: 'wood' });
        P.b(S, 0, y, -0.06, w - 0.2, 0.03, 0.24, 'wood', 0x3a2418, [w / 6, 0.03, 0.24]);
        P.b(S, 0, y - 0.015, 0.04, w - 0.2, 0.015, 0.02, 'led', k === 1 ? 0xff3fa0 : 0xffa040, [w / 6, 0.015, 0.02]);
        const n = Math.floor((w - 0.3) / 0.13);
        for (let i = 0; i < n; i++) {
          const B = K.body('bottle', { snd: 'bottle_break' }), x = -(w - 0.3) / 2 + (i + 0.5) * (w - 0.3) / n, hh = 0.2 + ((i * 7 + k * 3) % 4) * 0.03;
          const col = pickc([0x2a6a3a, 0x8a4a12, 0xd8c070, 0x9ac8e0, 0x6a1a2a, 0xc8a040, 0x3a3a8a], i * 3 + k);
          P.b(B, x, y + 0.03, -0.06, 0.08, hh, 0.08, 'bottle', col, 1);
          P.b(B, x, y + 0.03 + hh, -0.06, 0.035, 0.09, 0.035, 'bottle', col, 1);
          P.b(B, x, y + 0.12 + hh, -0.06, 0.04, 0.025, 0.04, 'metal', i % 2 ? 0xd0a640 : 0x1a1a1a, 1);
          P.b(B, x, y + 0.03 + hh * 0.3, -0.0125, 0.06, hh * 0.4, 0.015, 'paper', pickc([0xf0ece2, 0x1a1a1a, 0xe8c040, 0xd83a3a], i + k), 1);
        }
      });
    },
    // バーのカウンター(前に ピンクの光の線・上に ビールの注ぎ口と グラス)
    lv_counter(K, P, o) {
      const w = o.w || 2.6, C = K.body('counter', { snd: 'wood' });
      P.b(C, 0, 0, 0, w, 1.0, 0.55, 'wood', 0x221410, [w / 8, 0.5, 0.55]);
      for (let i = 0; i < Math.round(w / 0.3); i++) P.b(C, -w / 2 + 0.15 + i * 0.3, 0.08, 0.2825, 0.03, 0.84, 0.015, 'wood', 0x3a2418, [0.03, 0.42, 0.015]);
      const T = K.body('counter-top', { snd: 'wood' });
      P.b(T, 0, 1.0, 0.03, w + 0.1, 0.06, 0.65, 'wood', 0x6a4228, [w / 8, 0.06, 0.33]);
      P.b(T, 0, 0.985, 0.33, w, 0.015, 0.03, 'led', 0xff3fa0, [w / 6, 0.015, 0.03]);
      const R = K.body('foot-rail', { stick: true, snd: 'metal' });
      P.b(R, 0, 0.22, 0.39, w - 0.2, 0.05, 0.05, 'chrome', 0xc0c3c8, [w / 6, 0.05, 0.05]);
      for (const sx of [-1, 1]) P.b(R, sx * (w / 2 - 0.3), 0.2, 0.32, 0.04, 0.09, 0.09, 'chrome', 0xc0c3c8, 1);
      const tx = o.tap || -w * 0.2, Tp = K.body('beer-tap', { snd: 'metal' });
      P.b(Tp, tx, 1.06, -0.05, 0.36, 0.06, 0.14, 'chrome', 0xc8cbd0, [0.18, 0.06, 0.14]);
      P.b(Tp, tx, 1.12, -0.05, 0.08, 0.3, 0.08, 'chrome', 0xc8cbd0, [0.08, 0.15, 0.08]);
      P.b(Tp, tx, 1.42, -0.05, 0.5, 0.07, 0.1, 'chrome', 0xc8cbd0, [0.25, 0.07, 0.1]);
      [[-0.17, 0xd83a3a], [0, 0xffc040], [0.17, 0x111114]].forEach(([dx, col]) => P.b(Tp, tx + dx, 1.49, -0.05, 0.045, 0.16, 0.045, 'plastic', col, 1));
      (o.glasses || [[0.3, 0.05], [0.42, -0.1], [0.75, 0.08], [-0.75, 0.02]]).forEach(([x, z], i) => {
        const G = K.body('glass', { snd: 'bottle_break' });
        P.b(G, x * w / 2.6, 1.06, z, 0.08, 0.14, 0.08, 'bottle', i % 2 ? 0xe8b040 : 0xd8e8f0, 1);
        if (!(i % 2)) P.b(G, x * w / 2.6, 1.2, z, 0.08, 0.03, 0.08, 'plastic', 0xf6f2e8, 1);
      });
    },
    // バーのいす(銀の脚+赤い座面)
    lv_stool(K, P, o) {
      const S = K.body('stool', { snd: 'metal' });
      P.b(S, 0, 0, 0, 0.36, 0.03, 0.36, 'chrome', 0xc0c3c8, [0.18, 0.03, 0.18]);
      P.b(S, 0, 0.03, 0, 0.05, 0.66, 0.05, 'chrome', 0xc0c3c8, [0.05, 0.22, 0.05]);
      P.b(S, 0, 0.3, 0, 0.3, 0.03, 0.03, 'chrome', 0xc0c3c8, 1);
      disk(K, P, S, 0, 0.69, 0, 0.19, 0.08, 'fabric', o.c || 0xb8202a);
    },
    // 飲み物の冷蔵庫(ガラスの戸・中に かんと びん・上に 光る看板)
    lv_fridge(K, P, o) {
      const w = 0.9, h = 1.95, d = 0.7, F = K.body('fridge', { snd: 'metal' }), m = 'metal', c = 0x2a2b30;
      P.b(F, 0, 0, 0, w, 0.12, d, m, c, [0.3, 0.12, 0.35]);
      P.b(F, 0, h - 0.2, 0, w, 0.2, d, m, c, [0.3, 0.2, 0.35]);
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.03), 0.12, 0, 0.06, h - 0.32, d, m, c, [0.06, 0.4, 0.35]);
      P.b(F, 0, 0.12, -d / 2 + 0.02, w - 0.12, h - 0.32, 0.04, m, 0x16161a, [0.26, 0.4, 0.04]);
      P.b(F, 0, h - 0.22, 0, w - 0.12, 0.02, d - 0.2, 'lamp', 0xe8f4ff, [0.26, 0.02, 0.25]);
      P.b(F, 0, h - 0.17, d / 2 + 0.0075, w - 0.1, 0.14, 0.015, 'lamp', o.sign || 0xff4050, [0.4, 0.14, 0.015]);
      const ys = [0.12, 0.52, 0.92, 1.32];
      ys.forEach((y, k) => {
        if (k) P.b(F, 0, y - 0.02, 0, w - 0.12, 0.02, d - 0.1, 'chrome', 0xb8bcc2, [0.26, 0.02, 0.3]);
        for (let i = 0; i < 6; i++) {
          const B = K.body('can', { snd: 'plastic' }), x = -0.3 + i * 0.12, col = pickc([0xd83a3a, 0x3fb8ff, 0xe8c040, 0x3a8a3a, 0xe8e4dc, 0x8a5cff], i + k * 2);
          if (k === 3) { P.b(B, x, y, 0.12, 0.08, 0.22, 0.08, 'bottle', col, 1); P.b(B, x, y + 0.22, 0.12, 0.035, 0.08, 0.035, 'bottle', col, 1); }
          else { P.b(B, x, y, 0.12, 0.09, 0.16, 0.09, 'metal', col, 1); P.b(B, x, y + 0.16, 0.12, 0.07, 0.015, 0.07, 'chrome', 0xd0d4da, 1); }
        }
      });
      const G = K.body('fridge-glass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, 0, 0.12, d / 2 + 0.011, w - 0.02, h - 0.32, 0.022, 'glass', 0xd8ecf4, [0.11, 0.11, 0.022]);
      const H = K.body('fridge-handle', { stick: true, snd: 'metal' });
      P.b(H, w / 2 - 0.12, 0.6, d / 2 + 0.04, 0.04, 0.5, 0.035, 'chrome', 0xc0c3c8, [0.04, 0.25, 0.035]);
    },
    // ネオンの絵(壁に つく。字なし)。o.k = 'heart' | 'bolt' | 'star'
    lv_neon(K, P, o) {
      const pats = {
        heart: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
        bolt: ['...###', '..###.', '.####.', '######', '..###.', '.###..', '.##...', '##....'],
        star: ['...#...', '..###..', '#######', '.#####.', '.##.##.', '##...##'],
      };
      const pt = pats[o.k || 'heart'], px = o.px || 0.09, rows = pt.length, cols = pt[0].length, col = o.col || 0xff3fa0;
      const B = K.body('neon-board', { stick: true, snd: 'plastic' });
      P.b(B, 0, 0, 0.01, cols * px + 0.12, rows * px + 0.12, 0.02, 'plastic', 0x101014, [0.3, 0.3, 0.02]);
      const N = K.body('neon', { stick: true, lamp: true, snd: 'neon' });
      pt.forEach((r, j) => { for (let i = 0; i < cols; i++) if (r[i] === '#') P.b(N, -cols * px / 2 + (i + 0.5) * px, 0.06 + (rows - 1 - j) * px, 0.035, px, px, 0.03, 'neon', col, 1); });
    },
    // Tシャツを かけた 穴あきの板(壁につく)。シャツに 字は なし(星・丸・しまの もよう)
    lv_merchwall(K, P, o) {
      const w = o.w || 1.8, h = 1.5, B = K.body('pegboard', { stick: true, snd: 'wood' });
      P.b(B, 0, 0, 0.01, w, h, 0.02, 'wood', 0x3a3530, [0.3, 0.3, 0.02]);
      const cols = [[0x111114, 0xff3fa0], [0xe8e4dc, 0x2a5ab0], [0xff3fa0, 0x111114], [0xe8c040, 0x111114], [0x3a8a3a, 0xf0ece2], [0x2a2a6a, 0xffc040]];
      const n = Math.floor(w / 0.6), m = 2;
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const S = K.body('tshirt', { stick: true, snd: 'soft', landSnd: 'soft' }), x = -w / 2 + (i + 0.5) * w / n, y = 0.08 + j * 0.72, [c1, c2] = cols[(i + j * n) % cols.length], z = 0.0325;
        P.b(S, x, y, z, 0.36, 0.44, 0.025, 'fabric', c1, [0.18, 0.22, 0.025]);
        for (const sx of [-1, 1]) P.b(S, x + sx * 0.24, y + 0.3, z, 0.12, 0.14, 0.025, 'fabric', c1, 1);
        P.b(S, x, y + 0.44, z, 0.14, 0.03, 0.025, 'fabric', 0x2a2a2e, 1);
        const pz = z + 0.02;
        if ((i + j) % 3 === 0) { P.b(S, x, y + 0.16, pz, 0.16, 0.16, 0.015, 'paper', c2, 1); P.b(S, x, y + 0.2, pz + 0.004, 0.08, 0.08, 0.023, 'paper', c1, 1); }
        else if ((i + j) % 3 === 1) for (const dy of [0.1, 0.2, 0.3]) P.b(S, x, y + dy, pz, 0.3, 0.035, 0.015, 'paper', c2, 1);
        else { P.b(S, x, y + 0.2, pz, 0.18, 0.06, 0.015, 'paper', c2, 1); P.b(S, x, y + 0.14, pz, 0.06, 0.18, 0.015, 'paper', c2, 1); }
      }
    },
    // 物販の台(黒い布・たたんだシャツの山・CD の箱・トートバッグ)
    lv_merchtable(K, P, o) {
      const w = o.w || 1.4, T = K.body('merch-table', { snd: 'wood' });
      P.b(T, 0, 0, 0, w, 0.74, 0.6, 'fabric', 0x111114, [w / 4, 0.37, 0.3]);
      P.b(T, 0, 0.74, 0, w, 0.03, 0.6, 'wood', 0x2a2420, [w / 4, 0.03, 0.3]);
      [[-0.45, 0xff3fa0], [-0.12, 0x111114], [0.2, 0xe8e4dc]].forEach(([x, col], i) => {
        const S = K.body('shirts', { snd: 'soft' });
        for (let k = 0; k < 5; k++) P.b(S, x * w / 1.4, 0.77 + k * 0.04, 0.05, 0.28, 0.04, 0.24, 'fabric', k % 2 ? col : (col === 0x111114 ? 0x2a2a2e : col), 1);
      });
      const D = K.body('cds', { snd: 'plastic' });
      for (let k = 0; k < 4; k++) P.b(D, 0.5 * w / 1.4, 0.77, -0.15 + k * 0.1, 0.14, 0.03 + (k % 2) * 0.03, 0.09, 'plastic', pickc([0x2a5ab0, 0xd83a3a, 0x111114, 0xe8c040], k), 1);
      const B = K.body('tote', { snd: 'soft' });
      P.b(B, 0.5 * w / 1.4, 0.77, 0.2, 0.3, 0.32, 0.03, 'fabric', 0xe8dcc0, [0.15, 0.16, 0.03]);
      P.b(B, 0.5 * w / 1.4, 0.95, 0.2225, 0.12, 0.12, 0.015, 'paper', 0xff3fa0, 1);
    },
    // 天井からの ペンダントの明かり
    lv_pendant(K, P, o) {
      const L = K.body('pendant', { stick: true, lamp: true, snd: 'glass_small' }), top = o.top || 3.5, len = o.len || 1.0;
      P.b(L, 0, top - len, 0, 0.02, len, 0.02, 'metal', 0x1a1a1a, [0.02, 0.5, 0.02]);
      P.b(L, 0, top - len - 0.16, 0, 0.3, 0.16, 0.3, 'metal', o.c || 0x1a1a1c, 1);
      P.b(L, 0, top - len - 0.2, 0, 0.14, 0.04, 0.14, 'lamp', 0xffd890, 1);
    },
    // ===== 録音スタジオ(エリア4) =====
    // 大きな ミキサーの卓(木の台・手前に つまみの列・奥に 光るメーター・上に 小さいスピーカー2つと 画面)
    lv_console(K, P, o) {
      const w = o.w || 3.0, C = K.body('console', { snd: 'server_spark' });
      P.b(C, 0, 0, 0, w, 0.72, 0.9, 'wood', 0x3a2a1e, [0.375, 0.36, 0.45]);
      P.b(C, 0, 0.66, 0.5, w + 0.04, 0.1, 0.14, 'fabric', 0x1a1616, [0.375, 0.1, 0.14]);   // 手を置く 革のふち
      P.b(C, 0, 0.72, 0.25, w, 0.05, 0.4, 'metal', 0x2a2c30, [0.375, 0.05, 0.4]);        // 手前の段(フェーダー)
      P.b(C, 0, 0.72, -0.2, w, 0.13, 0.5, 'metal', 0x3a3c42, [0.375, 0.13, 0.5]);         // まん中の段(つまみ)
      P.b(C, 0, 0.85, -0.36, w, 0.3, 0.18, 'metal', 0x202226, [0.375, 0.3, 0.18]);        // 奥の メーターの台
      const n = Math.round(w / 0.125);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.07 + i * (w - 0.14) / (n - 1);
        P.b(C, x, 0.77, 0.18 + ((i * 7) % 5) * 0.035, 0.05, 0.035, 0.06, 'plastic', i % 8 === 7 ? 0xd83a3a : 0xe8e6e0, 1);   // フェーダーの つまみ(高さが ばらばら)
        for (let r = 0; r < 3; r++) P.b(C, x, 0.85, -0.38 + 0.15 + r * 0.11, 0.045, 0.04, 0.045, 'plastic', [0x3a8ad8, 0xe8c040, 0xd83a3a][r], 1);
        if (i % 2 === 0) P.b(C, x + 0.03, 0.9, -0.265, 0.1, 0.16, 0.012, 'led', i % 4 ? 0x40ff7a : 0xffd040, 1);   // 光る メーター
      }
      const S = K.body('daw-screen', { snd: 'tv_break' });
      P.b(S, 0, 1.15, -0.36, 0.2, 0.04, 0.14, 'metal', 0x1a1a1c, 1);
      P.b(S, 0, 1.19, -0.36, 0.05, 0.16, 0.05, 'metal', 0x1a1a1c, 1);
      P.b(S, 0, 1.3, -0.37, 0.9, 0.52, 0.04, 'plastic', 0x111114, [0.3, 0.26, 0.04]);
      [0x3a8ad8, 0x40ff7a, 0xff3fa0, 0xffd040].forEach((c, k) => P.b(S, 0, 1.36 + k * 0.1, -0.345, 0.8, 0.06, 0.01, 'screen', c, [0.2, 0.06, 0.01]));
      for (const sx of [-1, 1]) {
        const M = K.body('nearfield', { snd: 'speaker_blow' }), x = sx * (w / 2 - 0.35);
        P.b(M, x, 1.15, -0.36, 0.28, 0.42, 0.18, 'wood', BLACK, [0.14, 0.21, 0.18]);
        discV(K, P, M, x, 1.27, -0.26, 0.09, 0.02, 'metal', 0xe8e4da);
        P.b(M, x, 1.46, -0.265, 0.06, 0.06, 0.02, 'metal', 0x8a8c90, 1);
      }
    },
    // 機材の ラック(黒い わく・9段の 機械・つまみ・光る点)。1段ずつ 落ちる
    lv_outrack(K, P, o) {
      const F = K.body('outrack', { snd: 'metal' }), w = 0.62, d = 0.6, H = 1.86;
      P.b(F, 0, 0, 0, w, 0.08, d, 'metal', 0x18181a, [0.31, 0.08, 0.3]);
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.03), 0.08, 0, 0.06, H - 0.08, d, 'metal', 0x18181a, [0.06, 0.3, 0.3]);
      P.b(F, 0, H, 0, w, 0.06, d, 'metal', 0x18181a, [0.31, 0.06, 0.3]);
      for (let k = 0; k < 9; k++) {
        const U = K.body('rackunit', { snd: 'server_spark' }), y = 0.08 + k * 0.197, c = k % 3 === 1 ? 0xb8bcc2 : 0x2a2c30;
        P.b(U, 0, y, 0, w - 0.13, 0.19, d - 0.04, 'metal', c, [0.25, 0.19, 0.28]);
        P.b(U, 0, y + 0.01, d / 2 - 0.02, w - 0.04, 0.17, 0.02, 'metal', c === 0x2a2c30 ? 0x34363c : 0xc8ccd2, [0.29, 0.17, 0.02]);
        for (let i = 0; i < 4; i++) P.b(U, -0.18 + i * 0.1, y + 0.08, d / 2 + 0.005, 0.04, 0.04, 0.02, 'plastic', 0x111114, 1);
        P.b(U, 0.24, y + 0.1, d / 2 + 0.005, 0.03, 0.03, 0.02, 'led', pickc([0x40ff7a, 0xff4030, 0x3fb8ff, 0xffd040], k), 1);
      }
    },
    // 金のレコードの 額(壁に 3つ×2段。黒い台紙に 金の円盤)
    lv_goldrec(K, P, o) {
      const n = o.n || 3;
      for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) {
        const F = K.body('goldrec', { stick: true, snd: 'gold_clang' }), x = (i - (n - 1) / 2) * 0.78, y = j * 0.9;
        P.b(F, x, y, 0.02, 0.66, 0.8, 0.04, 'wood', 0x111114, [0.33, 0.4, 0.04]);
        P.b(F, x, y + 0.04, 0.05, 0.58, 0.72, 0.02, 'fabric', 0x1a1a22, [0.29, 0.36, 0.02]);
        discV(K, P, F, x, y + 0.46, 0.07, 0.22, 0.02, j ? 'chrome' : 'gold', j ? 0xd8dce4 : 0xd4a640);
        P.b(F, x, y + 0.42, 0.085, 0.08, 0.08, 0.012, 'paper', pickc([0xd83a3a, 0x3a8ad8, 0xf0ece2], i + j), 1);
        P.b(F, x, y + 0.1, 0.07, 0.36, 0.08, 0.012, 'paper', 0xe8e4da, 1);
      }
    },
    // 鍵盤(Xの台の上・白と黒の けん・つまみ)
    lv_synth(K, P, o) {
      const S = K.body('synth-stand', { snd: 'metal' });
      for (const sx of [-1, 1]) { P.b(S, sx * 0.4, 0, 0, 0.06, 0.04, 0.5, 'metal', 0x1a1a1c, [0.06, 0.04, 0.25]); P.b(S, sx * 0.4, 0.04, 0, 0.05, 0.7, 0.05, 'metal', 0x2a2b30, [0.05, 0.35, 0.05]); }
      P.b(S, 0, 0.6, 0, 0.85, 0.05, 0.05, 'metal', 0x2a2b30, [0.3, 0.05, 0.05]);
      const K2 = K.body('synth', { snd: 'plastic' }), w = 1.1;
      P.b(K2, 0, 0.74, 0, w, 0.09, 0.36, 'plastic', o.c || 0x2a2b30, [0.275, 0.09, 0.18]);
      P.b(K2, 0, 0.83, 0.07, w - 0.1, 0.025, 0.18, 'plastic', 0xf0eee8, [0.25, 0.025, 0.18]);
      for (let i = 0; i < 14; i++) if (i % 7 !== 2 && i % 7 !== 6) P.b(K2, -w / 2 + 0.1 + i * 0.065, 0.855, 0.03, 0.035, 0.025, 0.1, 'plastic', 0x111114, 1);
      for (let i = 0; i < 6; i++) P.b(K2, -w / 2 + 0.15 + i * 0.15, 0.83, -0.12, 0.04, 0.04, 0.04, 'plastic', i % 3 ? 0xe8e6e0 : 0xd83a3a, 1);
      P.b(K2, w / 2 - 0.18, 0.83, -0.12, 0.16, 0.05, 0.012, 'screen', 0x40ff7a, 1);
    },
    // ひくい机(上に びんと グラス)
    lv_ctable(K, P, o) {
      const T = K.body('ctable', { snd: 'wood' });
      P.b(T, 0, 0, 0, 1.0, 0.36, 0.55, 'wood', 0x2a1e16, [0.33, 0.18, 0.275]);
      P.b(T, 0, 0.36, 0, 1.04, 0.04, 0.59, 'marble', 0x1a1a1c, [0.35, 0.04, 0.3]);
      [[-0.32, -0.1, 0x6a3a12], [-0.12, 0.12, 0x2a5a2a], [0.3, -0.05, 0xd8e8f0]].forEach(([x, z, c]) => { const B = K.body('bottle', { snd: 'bottle_break' }); P.b(B, x, 0.4, z, 0.08, 0.24, 0.08, 'bottle', c, 1); P.b(B, x, 0.64, z, 0.035, 0.08, 0.035, 'bottle', c, 1); });
      for (const [x, z] of [[0.08, -0.14], [0.14, 0.1], [0.38, 0.16]]) { const G = K.body('glass', { shatter: true }); P.b(G, x, 0.4, z, 0.07, 0.1, 0.07, 'glass', 0xe8f4fa, 1); }
    },
    // 壁の 吸音の板(色の 四角い 布の板を ならべる)
    lv_foam(K, P, o) {
      const n = o.n || 4, B = K.body('foam', { stick: true, snd: 'soft' });
      for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) P.b(B, (i - (n - 1) / 2) * 0.62, j * 0.62, (0.08 - ((i + j) % 2) * 0.03) / 2, 0.58, 0.58, 0.08 - ((i + j) % 2) * 0.03, 'fabric', (i + j) % 2 ? 0x3a2a5a : 0x5a2a3a, [0.29, 0.29, 0.08]);
    },
    // ===== 録音スタジオの 小物(エリア4) =====
    // 床の じゅうたん(ふちどり・まん中に ひし形の 模様)
    lv_rug(K, P, o) {
      const w = o.w || 2.6, d = o.d || 1.8, R = K.body('rug', { snd: 'soft' });
      P.b(R, 0, 0, 0, w, 0.02, d, 'carpet', 0x6a2a24, [w / 3, 0.02, d / 2]);
      for (const sz of [-1, 1]) P.b(R, 0, 0.02, sz * (d / 2 - 0.1), w - 0.1, 0.008, 0.08, 'carpet', 0xd8b870, [w / 3, 0.008, 0.08]);
      for (const sx of [-1, 1]) P.b(R, sx * (w / 2 - 0.1), 0.02, 0, 0.08, 0.008, d - 0.28, 'carpet', 0xd8b870, [0.08, 0.008, d / 2]);
      for (const [x, z, s2] of [[0, 0, 0.5], [-0.7, 0, 0.25], [0.7, 0, 0.25]]) P.b(R, x, 0.02, z, s2, 0.008, s2, 'carpet', 0x1e2a4a, 1);
    },
    // スタジオの いす(5本の脚・黒い 座面と 背もたれ)
    lv_chair(K, P, o) {
      const L = K.body('chair-base', { snd: 'metal' });
      P.b(L, 0, 0, 0, 0.56, 0.05, 0.08, 'metal', 0x2a2b30, [0.28, 0.05, 0.08]); P.b(L, 0, 0, 0, 0.08, 0.05, 0.56, 'metal', 0x2a2b30, [0.08, 0.05, 0.28]);
      P.b(L, 0, 0.05, 0, 0.06, 0.38, 0.06, 'chrome', 0xc0c3c8, [0.06, 0.19, 0.06]);
      const S = K.body('chair', { snd: 'soft' });
      P.b(S, 0, 0.43, 0, 0.5, 0.09, 0.48, 'fabric', 0x1a1a1e, [0.25, 0.09, 0.24]);
      P.b(S, 0, 0.52, -0.22, 0.46, 0.6, 0.08, 'fabric', 0x1a1a1e, [0.23, 0.3, 0.08]);
      for (const sx of [-1, 1]) P.b(S, sx * 0.26, 0.52, 0, 0.05, 0.2, 0.32, 'plastic', 0x2a2b30, [0.05, 0.2, 0.32]);
    },
    // マイクの スタンド(3本足・まっすぐな 棒・銀の マイク・まるい ポップガード)
    lv_mstand(K, P, o) {
      const S = K.body('mstand', { snd: 'metal' });
      for (const [x, z] of [[0.22, 0], [-0.12, 0.18], [-0.12, -0.18]]) P.b(S, x / 2, 0, z / 2, Math.abs(x) + 0.04, 0.03, Math.abs(z) + 0.04, 'metal', 0x1a1a1c, 1);
      P.b(S, 0, 0.03, 0, 0.035, 1.45, 0.035, 'metal', 0x2a2b30, [0.035, 0.36, 0.035]);
      const M = K.body('studiomic', { stick: true, snd: 'metal' });
      P.b(M, 0, 1.44, 0.03, 0.09, 0.22, 0.09, 'chrome', 0xd0d4d8, [0.09, 0.11, 0.09]);
      P.b(M, 0, 1.4, 0, 0.06, 0.06, 0.06, 'metal', 0x1a1a1c, 1);
      P.b(M, 0, 1.43, 0.2, 0.2, 0.22, 0.012, 'fabric', 0x111114, 1); P.b(M, 0, 1.46, 0.2, 0.25, 0.16, 0.01, 'fabric', 0x111114, 1);
      P.b(M, 0, 1.53, 0.14, 0.02, 0.02, 0.17, 'metal', 0x1a1a1c, 1);
    },
    // 床に立つ あかり(黒い棒・布の かさ・光る 芯)
    lv_flamp(K, P, o) {
      const L = K.body('floorlamp', { lamp: true, snd: 'metal' });
      P.b(L, 0, 0, 0, 0.32, 0.03, 0.32, 'metal', 0x1a1a1c, [0.16, 0.03, 0.16]);
      P.b(L, 0, 0.03, 0, 0.03, 1.4, 0.03, 'metal', 0x2a2b30, [0.03, 0.35, 0.03]);
      P.b(L, 0, 1.38, 0, 0.12, 0.12, 0.12, 'lamp', 0xffd890, 1);
      P.b(L, 0, 1.34, 0, 0.44, 0.34, 0.44, 'fabric', 0xe8d8b0, [0.22, 0.34, 0.22]);
    },
    // 録音中の 赤い ランプの箱(字は 書かない・赤く 光る 板と 金具)
    lv_onair(K, P, o) {
      const L = K.body('onair', { stick: true, lamp: true, snd: 'glass_small' });
      P.b(L, 0, 0, 0.04, 1.1, 0.3, 0.08, 'metal', 0x1a1a1c, [0.275, 0.3, 0.08]);
      P.b(L, 0, 0.04, 0.085, 1.0, 0.22, 0.02, 'neon', 0xff2a2a, [0.25, 0.22, 0.02]);
    },
    // 天井から さげた 吸音の 雲(布の 大きな板)
    lv_cloud(K, P, o) {
      const C = K.body('cloud', { stick: true, snd: 'soft', landSnd: 'soft' }), top = o.top || 3.4, w = o.w || 1.6, d = o.d || 1.0;
      for (const sx of [-1, 1]) P.b(C, sx * (w / 2 - 0.1), top - 0.53, 0, 0.02, 0.53, 0.02, 'metal', 0x8a8c90, 1);
      P.b(C, 0, top - 0.6, 0, w, 0.1, d, 'fabric', o.c || 0x3a2a5a, [w / 2, 0.1, d / 2]);
    },
    // レコードの 木箱(箱の中に 色の せびょうしが ならぶ)
    lv_vinyl(K, P, o) {
      const B = K.body('vinyl-crate', { snd: 'wood' });
      P.b(B, 0, 0, 0, 0.7, 0.04, 0.4, 'wood', 0x8a6444, [0.35, 0.04, 0.4]);
      for (const sx of [-1, 1]) P.b(B, sx * 0.33, 0.04, 0, 0.04, 0.3, 0.4, 'wood', 0x8a6444, [0.04, 0.3, 0.4]);
      for (const sz of [-1, 1]) P.b(B, 0, 0.04, sz * 0.18, 0.62, 0.18, 0.04, 'wood', 0x7a5638, [0.31, 0.18, 0.04]);
      const cols = [0xd83a3a, 0x3a8ad8, 0xe8c040, 0x1a1a1c, 0x40b07a, 0xe8e4da, 0x8a3ad0];
      for (let i = 0; i < 7; i++) { const R = K.body('record', { snd: 'paper' }); P.b(R, -0.27 + i * 0.09, 0.04, 0, 0.03, 0.31, 0.3, 'paper', cols[i], 1); }
    },
    // 天井から さげた 光る ネオンの 管(クラブ)
    lv_tube(K, P, o) {
      const L = K.body('tube', { stick: true, lamp: true, snd: 'neon', landSnd: 'glass_small' }), top = o.top || 4.6, len = o.len || 1.6;
      P.b(L, 0, top - 0.5, 0, 0.015, 0.5, 0.015, 'metal', 0x1a1a1a, 1);
      P.b(L, 0, top - 0.5 - len + 0.01, 0, 0.06, len, 0.06, 'neon', o.col || 0xff3fa0, [0.06, len / 3, 0.06]);
    },
    // ===== クラブのフロア(エリア5) =====
    // DJ の 台(黒い台 0.9m・光る ふち)。上に スピーカーの山を 乗せる
    lv_riser(K, P, o) {
      const w = o.w || 6.4, d = o.d || 2.2, S = K.body('riser');
      P.b(S, 0, 0, 0, w, ST, d, 'wood', 0x1a1620, [0.64, 0.45, 0.55]);
      const L = K.body('riser-edge', { stick: true, lamp: true });
      for (const [yy, c] of [[ST - 0.05, 0xff3fa0], [0.08, 0x3fe0ff]]) P.b(L, 0, yy, d / 2 + 0.015, w, 0.05, 0.03, 'led', c, [0.64, 0.05, 0.03]);
      for (let k = 0; k < 7; k++) P.b(L, -w / 2 + 0.4 + k * (w - 0.8) / 6, 0.13, d / 2 + 0.015, 0.05, ST - 0.18, 0.03, 'chrome', 0x8a8c94, [0.05, 0.36, 0.03]);
    },
    // DJ の 机(前は 光る板・上に レコードの台2つ・ミキサー・パソコン)
    lv_djbooth(K, P, o) {
      const w = o.w || 2.2, B = K.body('djbooth', { snd: 'server_spark' });
      P.b(B, 0, 0, 0, w, 1.0, 0.75, 'metal', 0x1a1a1e, [0.275, 0.33, 0.375]);
      P.b(B, 0, 1.0, 0, w + 0.06, 0.05, 0.8, 'metal', 0x2a2b30, [0.3, 0.05, 0.4]);
      const F = K.body('djfront', { stick: true, lamp: true, snd: 'neon' });
      const cols = [0xff3fa0, 0x8a5cff, 0x3fb8ff, 0x40ffb0];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) P.b(F, -w / 2 + 0.1 + (i + 0.5) * (w - 0.2) / 8, 0.12 + j * 0.2, 0.385, (w - 0.2) / 8 - 0.02, 0.18, 0.02, 'led', cols[(i + j) % 4], 1);
      for (const sx of [-1, 1]) {
        const T = K.body('turntable', { snd: 'plastic' }), x = sx * (w / 2 - 0.38);
        P.b(T, x, 1.05, 0, 0.5, 0.1, 0.4, 'metal', 0xb8bcc2, [0.25, 0.1, 0.2]);
        disk(K, P, T, x - 0.03, 1.15, 0, 0.16, 0.02, 'rubber', 0x111114);
        P.b(T, x - 0.03, 1.17, 0, 0.05, 0.02, 0.05, 'paper', sx < 0 ? 0xff3fa0 : 0x3fb8ff, 1);
        P.b(T, x + 0.19, 1.15, -0.12, 0.03, 0.04, 0.2, 'chrome', 0xd0d3d6, 1);
      }
      const M = K.body('djmixer', { snd: 'plastic' });
      P.b(M, 0, 1.05, 0, 0.34, 0.08, 0.38, 'metal', 0x2a2b30, [0.17, 0.08, 0.19]);
      for (let i = 0; i < 4; i++) { P.b(M, -0.12 + i * 0.08, 1.13, 0.08, 0.03, 0.03, 0.05, 'plastic', 0xe8e6e0, 1); P.b(M, -0.12 + i * 0.08, 1.13, -0.08, 0.03, 0.03, 0.03, 'led', cols[i], 1); }
      const L = K.body('laptop', { snd: 'plastic' });
      P.b(L, 0, 1.05, -0.28, 0.3, 0.02, 0.2, 'metal', 0xc8ccd0, [0.15, 0.02, 0.2]);
      P.b(L, 0, 1.07, -0.37, 0.3, 0.2, 0.012, 'metal', 0xc8ccd0, [0.15, 0.2, 0.012]);
    },
    // 大きな ミラーボール(太い くさりで 天井の はりに つるす)。輪切りを 11枚 積んだ 丸
    lv_bigball(K, P, o) {
      const B = K.body('bigball', { stick: true, landSnd: 'glass_big', snd: 'glass_small' }), r = o.r || 0.8, cy = o.cy, n = 11, top = o.top || 4.5;
      P.b(B, 0, cy + r - 0.02, 0, 0.08, top - cy - r + 0.02, 0.08, 'chrome', 0x9a9ca2, 1);
      P.b(B, 0, cy + r - 0.05, 0, 0.22, 0.1, 0.22, 'chrome', 0xb8bcc2, 1);
      // 鏡の 小さな板(約 9cm 角)を 市松に 並べる。明るさを 4つに ばらして きらきら 見せる。板と板の間に 暗い すき間
      const n2 = Math.round(2 * r / 0.09), TILE = [0xffffff, 0xdce4f2, 0x3a4250, 0x2a3038];   // 白と暗い灰の 市松(明るさの差を 大きく)
      P.b(B, 0, cy - r * 0.7, 0, r * 1.3, r * 1.4, r * 1.3, 'metal', 0x15161a, [r * 0.65, r * 0.7, r * 0.65]);   // 中の 暗い芯(すき間から 見える)
      for (let i = 0; i < n2; i++) {
        const t = -1 + (i + 0.5) * 2 / n2, rr = r * Math.sqrt(1 - t * t) * 1.03, y = cy - r + i * 2 * r / n2, hh = 2 * r / n2 - 0.008;
        if (rr < 0.08) continue;
        for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
          const ww = 2 * rr * hw, m = Math.max(1, Math.round(ww / 0.09));
          for (let k = 0; k < m; k++) { const ti = ((i + k) % 2) * 2 + ((i * 3 + k * 5) % 7 < 2 ? 1 : 0); P.b(B, -ww / 2 + (k + 0.5) * ww / m, y, zc * rr, ww / m - 0.008, hh, bw * rr + 0.002, ti >= 2 ? 'carpet' : 'chrome', TILE[ti], 1); }   // 暗い板は つやを おさえて 白い板と はっきり 分ける
        }
      }
    },
    // シャンパンの グラスの塔(丸い机の上に 4段の ピラミッド。グラスは 1つずつ 割れる)
    lv_gtower(K, P, o) {
      const T = K.body('gt-table', { snd: 'wood' });
      P.b(T, 0, 0, 0, 0.5, 0.04, 0.5, 'metal', 0x2a2b30, [0.25, 0.04, 0.25]);
      P.b(T, 0, 0.04, 0, 0.08, 0.74, 0.08, 'chrome', 0xc0c3c8, [0.08, 0.37, 0.08]);
      disk(K, P, T, 0, 0.78, 0, 0.5, 0.05, 'marble', 0xf0ece4);
      let y = 0.83; const g = 0.13;
      [4, 3, 2, 1].forEach((m, k) => {
        for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
          const G = K.body('champ', { shatter: true, snd: 'glass_fine' }), x = (i - (m - 1) / 2) * g, z = (j - (m - 1) / 2) * g;
          P.b(G, x, y, z, 0.05, 0.08, 0.05, 'glass', 0xe8f4fa, 1);
          P.b(G, x, y + 0.08, z, 0.12, 0.06, 0.12, 'bottle', 0xf0d070, 1);
        }
        y += 0.14;
      });
      const B = K.body('champ-bottle', { snd: 'bottle_break' });
      P.b(B, 0.3, 0.83, 0.3, 0.09, 0.28, 0.09, 'bottle', 0x1e3a1e, 1); P.b(B, 0.3, 1.11, 0.3, 0.04, 0.1, 0.04, 'gold', 0xd4a640, 1);
    },
    // 氷の バケツと びんの 台(銀の台に びんが いっぱい)
    lv_icebar(K, P, o) {
      const T = K.body('icebar', { snd: 'metal' }), w = o.w || 1.4;
      P.b(T, 0, 0, 0, w, 0.95, 0.6, 'metal', 0x2a2b30, [0.35, 0.32, 0.3]);
      P.b(T, 0, 0.95, 0, w + 0.04, 0.04, 0.64, 'chrome', 0xc8ccd0, [0.36, 0.04, 0.32]);
      const L = K.body('icebar-led', { stick: true, lamp: true }); P.b(L, 0, 0.6, 0.31, w - 0.1, 0.05, 0.02, 'led', 0x3fe0ff, [0.35, 0.05, 0.02]);
      const cols = [0x1e3a1e, 0x6a3a12, 0xd8e8f0, 0x8a2a1a, 0xb07a2a, 0x2a2a6a];
      for (let i = 0; i < 2; i++) {
        const I = K.body('icebucket', { snd: 'metal' }), x = (i ? 1 : -1) * w * 0.25;
        P.b(I, x, 0.99, 0, 0.36, 0.22, 0.36, 'chrome', 0xd0d4d8, [0.18, 0.11, 0.18]);
        P.b(I, x, 1.15, 0, 0.3, 0.06, 0.3, 'glass', 0xe8f8ff, [0.15, 0.06, 0.15]);
        for (let k = 0; k < 4; k++) { const B = K.body('bottle', { snd: 'bottle_break' }), bx = x + (k % 2 ? 0.07 : -0.07), bz = k < 2 ? -0.07 : 0.07; P.b(B, bx, 1.21, bz, 0.08, 0.26, 0.08, 'bottle', cols[(k + i * 2) % 6], 1); P.b(B, bx, 1.47, bz, 0.035, 0.09, 0.035, 'bottle', cols[(k + i * 2) % 6], 1); }
      }
      for (let k = 0; k < 4; k++) { const G = K.body('glass', { shatter: true }); P.b(G, -0.08 + k * 0.06 - 0.02, 0.99, 0.2, 0.06, 0.12, 0.06, 'glass', 0xe8f4fa, 1); }
    },
  },
  areas: [
    // ---- エリア1: 客席から見たステージ ----
    { time: 30,
      goal: { text: 'ステージを こわせ', target: 'スピーカーの山' },
      room: { x0: -3.6, x1: 3.6, zf: -0.6, zb: -13.4, h: 4.6, wall: 0x2e2c36, baseColor: 0x0c0c0e, skip: ['B'],
        floor: { mat: 'concrete', colors: [0x5a5866, 0x666472], tile: 1.0 },
        pillarX: [-2.3, 2.3], pillarZ: [-3.4, -7.0], pillarColor: 0x3c3c42, pillarSize: 0.6,
        beamColor: 0x1e1e22, ceilColor: 0x18181b, lamps: 'none' },
      items: [
        ['lv_stage', 0, -10.9, 0, { free: true }],
        ['lv_curtain', -2.8, -13.4, 0, { y: ST, w: 1.6, h: 3.35, free: true }], ['lv_curtain', 2.8, -13.4, 0, { y: ST, w: 1.6, h: 3.35, free: true }],
        ['lv_led', 0, -13.36, 0, { y: 1.55, w: 4.0, h: 2.25, free: true }],
        ['lv_stack', -1.3, -8.95, 0, { y: ST, target: 0.25 }], ['lv_stack', 1.3, -8.95, 0, { y: ST, target: 0.25 }],   // ▼は まん中寄り(縦長の画面でも見える)
        ['lv_drums', 0.5, -11.6, 0, { y: ST }],
        ['lv_piano', -1.75, -10.45, 1, { y: ST }],
        ['lv_amp', 0.95, -9.85, 0, { y: ST }],
        ['lv_bass', 2.6, -9.95, 0, { y: ST, free: true }],
        ['lv_mic', -0.3, -9.4, 0, { y: ST, free: true }], ['lv_mic', 0.35, -9.35, 0, { y: ST, free: true }],
        ['lv_wedge', -0.38, -8.7, 0, { y: ST }], ['lv_wedge', 0.38, -8.7, 0, { y: ST }],
        ['lv_ttower', -3.3, -12.95, 0, { y: ST, h: 3.0, free: true }], ['lv_ttower', 3.3, -12.95, 0, { y: ST, h: 3.0, free: true }],
        ['lv_truss', 0, -12.95, 0, { free: true, w: 6.9, y0: ST + 3.0, lights: [[-2.6, 0.13, 1], [-1.3, 0.13, 1], [0, 0.13, 1], [1.3, 0.13, 1], [2.6, 0.13, 1]], ci: 1 }],
        ['lv_truss', 0, -8.95, 0, { w: 3.6, y0: ST + 2.99, lights: [[-0.6, 0.13, 1], [-0.3, -0.13, 1], [0, 0.13, 1], [0.3, -0.13, 1], [0.6, 0.13, 1]] }],
        ['lv_barr', -2.05, -7.95, 0, { free: true, h: 0.62 }], ['lv_barr', 2.05, -7.95, 0, { free: true, h: 0.62 }],   // 低い柵は 左右の はしだけ(まん中は ステージが 見える)
        ['lv_barr', -0.72, -7.95, 0, { w: 1.38, h: 0.62 }], ['lv_barr', 0.72, -7.95, 0, { w: 1.38, h: 0.62 }],   // 手前の まん中にも 低い鉄の柵(画面の下が 空の床に ならない・撃つと 火花)
        ['lv_ball', 0, -6.9, 0, { cy: 3.5 }],
        ['lv_htable', -1.35, -5.6, 0, { free: true }], ['lv_htable', 1.2, -6.3, 0, { cups: [[0.0, 0.1, 1], [-0.12, -0.06, 2], [0.13, -0.05, 0]] }],
        ['lv_htable', -0.95, -7.25, 0, { cups: [[0.08, 0.05, 2], [-0.1, -0.08, 1]] }],   // 左の はしへ(まん中を あける)
        ['lv_poster', -2.3, -6.69, 0, { y: 1.2, k: 0, free: true }], ['lv_poster', 2.3, -6.69, 0, { y: 1.2, k: 1, free: true }],
        ['lv_poster', -2.3, -3.09, 0, { y: 1.1, k: 2, free: true }], ['lv_poster', 2.3, -3.09, 0, { y: 1.1, k: 0, free: true }],
        ['lv_house', 0, -0.9, 0],
        // ふり返る途中に 見える 横のかべの ネオン(まっ暗に しない)
        ['lv_neon', 3.6, -5.2, 3, { y: 1.9, k: 'star', col: 0x3fe0ff, free: true }], ['lv_neon', 3.6, -1.9, 3, { y: 1.7, k: 'heart', col: 0xff3fa0, free: true }],
        ['lv_neon', 3.6, -9.6, 3, { y: 2.0, k: 'bolt', col: 0xffd040, px: 0.08, free: true }],
        ['lv_neon', 3.6, -11.4, 3, { y: 1.5, k: 'heart', col: 0xff5a3a, px: 0.12, free: true }], ['lv_neon', -3.6, -11.4, 1, { y: 1.5, k: 'star', col: 0x3fe0ff, px: 0.12, free: true }],
        ['lv_neon', 3.6, -10.5, 3, { y: 3.05, k: 'star', col: 0x8a5cff, px: 0.07, free: true }], ['lv_neon', -3.6, -10.5, 1, { y: 3.05, k: 'heart', col: 0xffd040, px: 0.07, free: true }],
        ['lv_neon', -3.6, -9.6, 1, { y: 2.0, k: 'heart', col: 0xff3fa0, px: 0.08, free: true }],
        ['lv_neon', -3.6, -5.2, 1, { y: 1.9, k: 'bolt', col: 0xffd040, px: 0.08, free: true }], ['lv_neon', -3.6, -1.9, 1, { y: 1.7, k: 'star', col: 0x8a5cff, free: true }],
        ['lv_poster', 3.6, -4.4, 3, { y: 1.0, k: 1, free: true }], ['lv_poster', 3.6, -8.4, 3, { y: 1.1, k: 2, free: true }], ['lv_poster', -3.6, -8.4, 1, { y: 1.1, k: 0, free: true }],
      ] },
    // ---- エリア2: ステージ裏の機材部屋(奥の壁が はじける) ----
    { time: 17, camera: { pos: [0, 2.45, -12.4], look: [0, 0.9, -21] }, moveTime: 2.0,
      spot: { pos: [0, 3.2, -14.0], target: [0, 0.6, -19.0], power: 70, angle: 0.95 },
      hint: 'ステージの裏だ! 楽屋の鏡と 機材を こわせ',
      goal: { text: '機材部屋を こわせ', target: '楽屋の鏡と 機材ケース' },
      wall: { x: 0, z: -13.55, w: 7.2, h: 4.85, color: 0x2e2c36 },
      room: { x0: -3.6, x1: 3.6, zf: -13.4, zb: -21, h: 3.4, wall: 0x4a4a50, wallMat: 'concrete', baseColor: 0x1a1a1c, skip: ['R'],
        floor: { mat: 'concrete', colors: [0x5a5a60, 0x525258], tile: 1.0 },
        pillarX: [-3.0, 3.0], pillarZ: [-14.0, -20.4], pillarColor: 0x5a5a60, pillarSize: 0.5,
        beamColor: 0x3a3a40, ceilColor: 0x404046, lamps: 'panel', lampX: [0], lampZ: [-15.6, -18.6], lampColor: 0xeef4ff },
      items: [
        ['lv_dresser', 0, -20.75, 0, { w: 2.4, target: 0.3 }],
        ['lv_fstack', -0.95, -17.2, 0, { target: 0.3 }],
        ['lv_guitars', 1.3, -16.5, 0],
        ['lv_costume', 1.85, -18.5, 0, { w: 1.3 }],
        ['lv_reel', 0.35, -15.0, 1],
        ['lv_reel', -1.2, -15.4, 1],   // 採点11回目: 速い人で 4.7秒だったので ケーブルの リールを もう1つ
        ['lv_crates', -2.0, -19.5, 0],   // 採点11回目: 画面に 入る所へ 寄せて 数える物に
        ['lv_reel', 2.0, -20.2, 0, { col: 0x3a8ad8 }], ['lv_reel', -2.3, -17.4, 1],   // 採点12回目: 速い人で 4.8秒だったので リールを もう2つ
        ['lv_fstack', 2.7, -14.6, 3, { s: [[0.8, 0.6, 0.5, 0x22242a], [0.6, 0.4, 0.45, 0x1a1a1c]], c: 1, free: true }],
        ['lv_shelf', -3.3, -15.6, 1, { w: 1.6, free: true }],
      ] },
    // ---- エリア3: ふり返ると バーと物販(手前の壁が はじける) ----
    { time: 16, camera: { pos: [-0.2, 1.65, -1.0], look: [-0.2, 1.4, 5.5] }, moveTime: 1.8,
      spot: { pos: [0, 3.3, 0.4], target: [0, 1.0, 4.2], power: 95, angle: 1.0 },
      hint: 'うしろに バー! 酒だなと 冷蔵庫を こわせ',
      goal: { text: 'バーと物販を こわせ', target: '酒だなと 冷蔵庫' },
      wall: { x: 0, z: -0.45, w: 7.2, h: 4.85, color: 0x2e2c36 },
      room: { x0: -3.6, x1: 3.6, zf: 5.5, zb: -0.6, h: 3.6, wall: 0x2a2228, baseColor: 0x0c0a0c, skip: ['B'], front: true,
        floor: { mat: 'wood', colors: [0x3a2418, 0x32200f], tile: 0.5 },
        pillarX: [-3.0, 3.0], pillarZ: [0.0, 4.9], pillarColor: 0x2a2228, pillarSize: 0.5,
        beamColor: 0x1a1416, ceilColor: 0x141012, ceilMat: 'wood', lamps: 'panel', lampX: [-0.4], lampZ: [2.2], lampColor: 0xffe0b0 },
      items: [
        ['lv_backbar', 0.0, 5.25, 2, { w: 1.8, target: 0.3 }],
        ['lv_fridge', -1.45, 5.15, 2, { target: 0.3 }],
        ['lv_merchwall', 1.65, 5.5, 2, { y: 0.9, w: 1.5 }],
        ['lv_neon', 0.0, 5.5, 2, { y: 2.72, k: 'heart', col: 0xff3fa0 }],
        ['lv_neon', 1.65, 5.5, 2, { y: 2.55, k: 'bolt', col: 0xffd040, px: 0.08 }],
        ['lv_counter', -0.35, 3.4, 2, { w: 2.4 }],
        ['lv_stool', -1.2, 2.65, 0], ['lv_stool', -0.35, 2.65, 0, { c: 0x2a2a6a }], ['lv_stool', 0.5, 2.65, 0],
        ['lv_merchtable', 1.75, 3.4, 2, { w: 1.1 }],
        ['lv_pendant', -1.15, 3.7, 0, { top: 3.5, free: true }], ['lv_pendant', -0.35, 3.7, 0, { top: 3.5, c: 0x8a1c22, free: true }], ['lv_pendant', 0.45, 3.7, 0, { top: 3.5, free: true }],
      ] },
    // ---- エリア4: 録音スタジオ(機材部屋の 右の壁が はじける) ----
    { time: 23, camera: { pos: [2.7, 1.62, -17.2], look: [12.0, 1.25, -17.2] }, moveTime: 2.2,
      spot: { pos: [5.5, 3.2, -17.2], target: [8.8, 0.6, -17.2], power: 150, angle: 1.05 },
      hint: '録音スタジオだ! ミキサーと 金のレコードを こわせ',
      goal: { text: 'スタジオを こわせ', target: 'ミキサーと 金のレコード' },
      wall: { x: 3.75, z: -17.2, rot: 1, w: 7.6, h: 3.65, color: 0x4a4a50, mat: 'concrete' },
      room: { x0: 3.6, x1: 12.0, zf: -13.4, zb: -21, h: 3.4, wall: 0x6a5a4a, baseColor: 0x1a1410, skip: ['L', 'B'], front: true,
        floor: { mat: 'wood', colors: [0x6a4a30, 0x5e4229], tile: 1.2 },
        pillarX: [11.3], pillarZ: [-14.0, -20.4], pillarColor: 0x4a3a2e, pillarSize: 0.5,
        beamColor: 0x3a2e24, ceilColor: 0x2a221c, ceilMat: 'wood', lamps: 'panel', lampX: [6.0, 9.6], lampZ: [-17.2], lampColor: 0xffe8c8 },
      items: [
        ['lv_console', 7.0, -17.2, 3, { w: 2.9, target: 0.3 }],
        ['lv_goldrec', 12.0, -17.2, 3, { y: 1.0, n: 4, target: 0.35 }],
        ['lv_outrack', 11.55, -19.3, 3], ['lv_outrack', 11.55, -15.1, 3],
        ['lv_synth', 9.6, -19.0, 3, { c: 0x8a2a1e }], ['lv_synth', 9.6, -15.4, 3],
        ['lv_amp', 10.6, -20.5, 0], ['lv_guitars', 10.5, -13.95, 2],
        ['lv_ctable', 8.6, -18.4, 1], ['sofa', 9.9, -17.2, 3, { color: 0x5a2a2a, w: 2.0, free: true }],
        ['lv_foam', 7.6, -13.4, 2, { y: 1.0, n: 5, free: true }],
        ['lv_rug', 5.1, -17.2, 1, { w: 2.8, d: 1.7, free: true }],
        ['lv_chair', 9.0, -19.9, 0], ['lv_mstand', 8.6, -15.6, 3], ['lv_flamp', 11.1, -16.0, 0],
        ['lv_onair', 12.0, -17.2, 3, { y: 2.92 }],
        ['lv_foam', 12.0, -19.4, 3, { y: 1.95, n: 2 }], ['lv_foam', 12.0, -15.0, 3, { y: 1.95, n: 2 }],
        ['lv_cloud', 7.4, -15.6, 0, { c: 0x3a2a5a, free: true }], ['lv_cloud', 7.4, -18.8, 0, { c: 0x5a2a3a, free: true }],
        ['lv_vinyl', 8.4, -20.4, 0],
      ] },
    // ---- エリア5: クラブの フロア(スタジオの 奥の壁が はじける・さいご) ----
    { time: 27, camera: { pos: [7.8, 1.75, -20.4], look: [7.8, 2.0, -30.6] }, moveTime: 2.0,
      spot: { pos: [7.8, 4.3, -22.5], target: [7.8, 0.8, -27.5], power: 100, angle: 1.0 },
      hint: 'クラブだ! ミラーボールと DJ の台を こわせ',
      goal: { text: 'クラブを こわせ', target: 'ミラーボールと DJ の台' },
      wall: { x: 7.8, z: -21.15, w: 8.4, h: 3.65, color: 0x6a5a4a },
      room: { x0: 3.6, x1: 12.0, zf: -21, zb: -30.6, h: 4.6, wall: 0x1e1a2a, baseColor: 0x0c0a10, skip: [],
        floor: { mat: 'led', colors: [0x2a1450, 0x14204a, 0x3a1040], tile: 1.2 },
        pillarX: [4.3, 11.3], pillarZ: [-30.0], pillarColor: 0x2a2436, pillarSize: 0.5,
        beamColor: 0x141018, ceilColor: 0x100c14, lamps: 'none' },
      items: [
        ['lv_riser', 7.8, -29.4, 0, { w: 6.4, d: 2.2, free: true }],
        ['lv_djbooth', 7.8, -29.2, 0, { y: ST, target: 0.3 }],
        ['lv_stack', 5.3, -29.6, 0, { y: ST }], ['lv_stack', 10.3, -29.6, 0, { y: ST }],
        ['lv_led', 7.8, -30.58, 0, { y: 1.15, w: 4.6, h: 2.6, free: true }],
        ['lv_bigball', 7.8, -24.9, 0, { cy: 3.35, r: 0.6, top: 4.6, target: 0.3 }],
        ['lv_truss', 7.8, -27.3, 0, { free: true, w: 7.6, y0: 3.7, hang: [-3.2, 3.2], lights: [[-2.4, 0.13, 1], [-1.2, -0.13, 1], [0, 0.13, 1], [1.2, -0.13, 1], [2.4, 0.13, 1]], ci: 2 }],
        ['lv_gtower', 6.7, -23.9, 0],
        ['lv_icebar', 9.1, -24.6, 0, { w: 1.2 }],
        ['sofa', 4.5, -25.5, 1, { color: 0x5a1e3a, free: true }], ['sofa', 11.1, -25.5, 3, { color: 0x1e2a5a, free: true }],
        ['lv_neon', 3.6, -27.0, 1, { y: 2.2, k: 'star', col: 0x3fe0ff, free: true }], ['lv_neon', 12.0, -27.0, 3, { y: 2.2, k: 'heart', col: 0xff3fa0, free: true }],
        ['lv_htable', 6.3, -26.7, 0, { cups: [[0.08, 0.05, 2], [-0.1, -0.08, 1], [0.1, -0.1, 0]] }], ['lv_htable', 9.4, -26.9, 0, { cups: [[-0.08, 0.06, 1], [0.1, -0.04, 2]] }],
        ['lv_stool', 10.0, -25.4, 0, { c: 0x2a2a6a, free: true }], ['lv_stool', 10.5, -24.4, 0, { free: true }],
        ['lv_tube', 5.9, -27.9, 0, { col: 0xff3fa0, free: true }], ['lv_tube', 9.7, -27.9, 0, { col: 0x3fe0ff, free: true }],
        ['lv_fstack', 7.8, -27.75, 0, { s: [[1.1, 0.5, 0.6, 0x1a1a1c]], c: 2 }],
      ] },
  ],
};
