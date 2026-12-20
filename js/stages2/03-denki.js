// 3面「家電の売り場」(v2)。明るい昼の店。通路の左に冷蔵庫、右に洗濯機、つきあたりに大きなテレビの壁。
//   手前に ノートPC・タブレットの展示台とレジ。白い柱が4本(壊すと天井が落ちる)。ブランド名・ロゴは なし。
//   物の名前はほかの面とぶつからないように 頭に dk_ をつける(props は全部の面で共通の箱に入るため)
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[(rnd() * a.length) | 0];

// 画面の絵(文字なしの 抽象的な景色)。u,v = 0〜1(v は下から)
const PICS = [
  (u, v) => v > 0.62 ? 0x3a8ef0 : v > 0.45 ? 0x8ad0ff : v > 0.3 ? 0x2ab0c8 : 0xf0d890,                  // 海と空
  (u, v) => v > 0.7 ? 0x4a2a8a : v > 0.52 ? 0xe0508a : v > 0.4 ? 0xffa040 : 0x2a1a3a,                   // 夕焼け
  (u, v) => v > 0.6 ? 0x9ad8ff : (v > 0.35 + 0.15 * Math.sin(u * 7) ? 0x3aa84a : 0x2a7a30),           // 緑の丘
  (u) => [0xf0f0f0, 0xf0e020, 0x20e0e0, 0x20e020, 0xe020e0, 0xe02020, 0x2020e0][Math.min(6, (u * 7) | 0)], // 色の帯
  (u, v) => v > 0.25 ? ((((u * 9) | 0) + ((v * 6) | 0)) % 3 ? 0x101a40 : 0xffd060) : 0x18203a,        // 夜の町
  (u, v) => (Math.hypot(u - 0.5, v - 0.5) < 0.22 ? 0xff7020 : v > 0.5 ? 0x60c0ff : 0xa0e0ff),           // 太陽
  (u, v) => v > 0.55 ? 0xffffff : v > 0.4 ? 0xc8d8e8 : 0x6a8aa8,                                        // 雪山
];
// 画面(cols × rows のかたまりで絵を描く)。cx,cz = 物の中の中心、y0 = 下、w,h = 大きさ、pic = 絵の番号
function screen(K, P, B, cx, y0, cz, w, h, pic, cols, rows) {
  const f = PICS[pic % PICS.length];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const c = f((i + 0.5) / cols, (j + 0.5) / rows);
    P.b(B, cx - w / 2 + (i + 0.5) * w / cols, y0 + j * h / rows, cz, w / cols, h / rows, 0.008, 'screen', c, 1);
  }
}

export default {
  id: 'v2-denki', no: 3,
  title: '家電の売り場', sub: 'テレビの壁を まるごと',
  color: '#2a5a7a', time: 60, hp: 1.12, backdrop: 'day',
  camera: { pos: [0, 1.64, 0.4], look: [0, 1.62, -9] },
  light: { sky: '#f4f8ff', ground: '#8a8680', skyPower: 0.72, sunPower: 0.3, sunColor: '#fff6e8', sun: [0.2, 1, 0.6], bg: '#cfe2f2',
    points: [{ pos: [0, 3.2, -4.0], color: '#ffffff', power: 5, distance: 10 }, { pos: [0, 2.4, -7.8], color: '#dceaff', power: 6, distance: 7 }] },
  spot: { pos: [0, 3.7, -3.0], target: [0, 0.8, -8.0], power: 50, angle: 1.0 },
  blast: 0.38,
  bgm: { tempo: 124, key: 'C', mood: 'light' },
  room: { x0: -3.8, x1: 3.8, zf: 0.5, zb: -9.5, h: 4.0, wall: 0xdedcd6, baseColor: 0x9a9da2,
    windowsB: [[-3.6, -1.2], [-0.9, 0.9], [1.2, 3.6]], winY: [3.3, 3.95], glass: 0xe0f2ff,
    floor: { mat: 'marble', colors: [0xd6d6d2, 0xc8c8c4], tile: 0.6 },
    pillarX: [-1.45, 1.45], pillarZ: [-2.0, -6.6], pillarColor: 0xdcdad2, pillarSize: 0.5,
    beamColor: 0xdcdad4, ceilColor: 0xe6e6e2, lampX: [-0.62, 0.62], lampZ: [-1.3, -4.3, -7.3], lampColor: 0xffffff },
  props: {
    // つきあたりの壁: 黒い板 + テレビ台
    dk_tvwall(K, P) {
      const W = K.body('dk_tvpanel', { stick: true });
      P.b(W, 0, 0.5, 0.02, 7.4, 2.75, 0.04, 'plastic', 0x24262a, [0.3, 0.3, 0.04]);
      P.b(W, 0, 3.22, 0.05, 7.4, 0.06, 0.1, 'led', 0x8ac8ff, [0.4, 0.06, 0.1]);
      const C = K.body('dk_tvcab');
      P.b(C, 0, 0, 0.27, 7.4, 0.08, 0.5, 'plastic', 0x2a2c30, [0.4, 0.08, 0.25]);
      P.b(C, 0, 0.08, 0.27, 7.4, 0.4, 0.5, 'plastic', 0xf2f2ee, [0.25, 0.2, 0.25]);
      P.b(C, 0, 0.48, 0.27, 7.4, 0.04, 0.52, 'wood', 0x8a6a4a, [0.3, 0.04, 0.26]);
      for (let i = 0; i < 12; i++) P.b(C, -3.4 + i * 0.62, 0.15, 0.525, 0.5, 0.012, 0.01, 'metal', 0x9aa0a6, [0.25, 0.012, 0.01]);
    },
    // テレビ(はば w・高さ h)。stand なら台の上に足で立つ、なければ壁かけ(stick)
    dk_tv(K, P, o) {
      const w = o.w, h = o.h, T = K.body('dk_tv', { stick: !o.stand, snd: 'tv_break' }), y0 = o.stand ? 0.12 : 0;
      if (o.stand) {
        P.b(T, 0, 0, -0.02, w * 0.36, 0.02, 0.24, 'metal', 0x3a3c40, [w * 0.18, 0.02, 0.24]);
        P.b(T, 0, 0.02, -0.06, 0.1, 0.12, 0.05, 'metal', 0x3a3c40, 1);
      } else P.b(T, 0, y0 + h * 0.3, -0.06, w * 0.4, h * 0.4, 0.04, 'metal', 0x3a3c40, [w * 0.2, h * 0.2, 0.04]);
      P.b(T, 0, y0, -0.024, w, h, 0.04, 'plastic', 0x0e0f11, [0.26, 0.22, 0.04]);
      screen(K, P, T, 0, y0 + 0.03, 0.0, w - 0.06, h - 0.06, o.pic || 0, Math.max(4, Math.round(w / 0.2)), Math.max(3, Math.round(h / 0.18)));
      P.b(T, w / 2 - 0.08, y0 + 0.006, -0.002, 0.03, 0.02, 0.006, 'led', 0xff3030, 1);
    },
    // 冷蔵庫(前 = +z)。色 c、つや mat
    dk_fridge(K, P, o) {
      const F = K.body('dk_fridge'), c = o.c || 0xd0d2d4, m = o.mat || 'metal', w = 0.74, h = o.h || 1.82, d = 0.68;
      P.b(F, 0, 0, 0, w, 0.06, d - 0.04, 'plastic', 0x202124, [0.37, 0.06, 0.32]);
      P.b(F, 0, 0.06, -0.02, w, h - 0.06, d - 0.04, m, c, [0.25, 0.26, 0.32]);
      // 上の両開きドア・下の引き出し2つ
      const dy = 0.06 + (h - 0.06) * 0.42, dt = 0.04;
      const fr = d / 2 - 0.04, dz = fr + dt / 2, hz = fr + dt + 0.0175;
      P.b(F, -w / 4 - 0.003, dy, dz, w / 2 - 0.012, h - dy - 0.01, dt, m, c, [0.18, 0.25, dt]);
      P.b(F, w / 4 + 0.003, dy, dz, w / 2 - 0.012, h - dy - 0.01, dt, m, c, [0.18, 0.25, dt]);
      P.b(F, 0, 0.08, dz, w - 0.01, (dy - 0.1) / 2 - 0.01, dt, m, c, [0.25, 0.17, dt]);
      P.b(F, 0, 0.08 + (dy - 0.1) / 2, dz, w - 0.01, (dy - 0.1) / 2 - 0.01, dt, m, c, [0.25, 0.17, dt]);
      // 取っ手
      for (const x of [-0.05, 0.05]) P.b(F, x, dy + 0.2, hz, 0.025, 0.55, 0.035, 'chrome', 0xd8dadc, [0.025, 0.27, 0.035]);
      for (let k = 0; k < 2; k++) P.b(F, 0, 0.08 + (k + 0.75) * (dy - 0.1) / 2, hz, 0.4, 0.025, 0.035, 'chrome', 0xd8dadc, [0.2, 0.025, 0.035]);
      // 小さな表示(光る)と 値札(文字なし)
      P.b(F, -0.2, dy + 0.62, fr + dt + 0.002, 0.1, 0.05, 0.006, 'led', 0x60d0ff, 1);
      const T = K.body('dk_pop');
      P.b(T, 0.1, h, 0.1, 0.03, 0.08, 0.03, 'plastic', 0x666a70, 1);
      P.b(T, 0.1, h + 0.08, 0.1, 0.34, 0.22, 0.03, 'paper', o.pop || 0xffd23a, [0.17, 0.11, 0.03]);
      P.b(T, 0.1, h + 0.1, 0.116, 0.26, 0.06, 0.004, 'paper', 0xe8402a, 1);
    },
    // 洗濯機(ドラム式・前 = +z)。上に乾燥機を重ねる(top)
    dk_washer(K, P, o) {
      const one = (y, c, B) => {
        P.b(B, 0, y, 0, 0.6, 0.84, 0.62, 'plastic', c, [0.2, 0.21, 0.31]);
        P.b(B, 0, y + 0.7, 0.315, 0.56, 0.12, 0.012, 'plastic', 0xdedede, [0.28, 0.12, 0.012]);
        P.b(B, 0.16, y + 0.73, 0.325, 0.16, 0.06, 0.006, 'screen', 0x40d0a0, 1);
        P.b(B, -0.16, y + 0.73, 0.325, 0.05, 0.05, 0.02, 'chrome', 0xc8cacc, 1);
        // まるい窓(四角を組んで丸く): 金属のふち + ガラス
        const cy = y + 0.34;
        P.b(B, 0, cy - 0.21, 0.32, 0.26, 0.42, 0.03, 'chrome', 0xbfc2c6, [0.13, 0.14, 0.03]);
        P.b(B, 0, cy - 0.13, 0.32, 0.42, 0.26, 0.03, 'chrome', 0xbfc2c6, [0.14, 0.13, 0.03]);
        P.b(B, 0, cy - 0.18, 0.32, 0.36, 0.36, 0.03, 'chrome', 0xbfc2c6, [0.12, 0.12, 0.03]);
        const G = K.body('dk_washglass', { shatter: true, stick: true });
        P.b(G, 0, cy - 0.13, 0.338, 0.26, 0.26, 0.012, 'glass', 0x8ab0c8, 9);
        P.b(G, 0, cy - 0.09, 0.338, 0.33, 0.18, 0.012, 'glass', 0x8ab0c8, 9);
      };
      one(0, o.c || 0xf4f4f2, K.body('dk_washer'));
      if (o.top) one(0.84, o.top, K.body('dk_dryer'));
      else { const T = K.body('dk_pop'); P.b(T, 0, 0.84, 0, 0.03, 0.08, 0.03, 'plastic', 0x666a70, 1); P.b(T, 0, 0.92, 0, 0.32, 0.2, 0.03, 'paper', o.pop || 0xe8402a, [0.16, 0.1, 0.03]); }
    },
    // ノートPC・タブレットの展示台
    dk_table(K, P, o) {
      const w = o.w || 1.6, d = o.d || 0.8, T = K.body('dk_table');
      P.b(T, 0, 0, 0, w - 0.1, 0.1, d - 0.1, 'plastic', 0x2a2c30, [0.4, 0.1, 0.35]);
      P.b(T, 0, 0.1, 0, w - 0.06, 0.7, d - 0.06, 'plastic', 0xf6f6f4, [0.2, 0.175, 0.18]);
      P.b(T, 0, 0.8, 0, w, 0.05, d, 'wood', 0xb89a74, [0.2, 0.05, 0.2]);
      P.b(T, 0, 0.3, d / 2 - 0.02, w - 0.06, 0.06, 0.02, 'led', 0x60b0ff, [0.4, 0.06, 0.02]);
      // ノートPC(手前の列)
      const n = Math.round(w / 0.45);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * w / n, L = K.body('dk_laptop', { snd: 'tv_break' });
        P.b(L, x, 0.85, 0.12, 0.34, 0.018, 0.24, 'metal', pick([0xc8cacc, 0x3a3c40, 0xd8c0a8]), [0.17, 0.018, 0.12]);
        P.b(L, x, 0.868, 0.13, 0.3, 0.004, 0.14, 'plastic', 0x1a1a1c, [0.15, 0.004, 0.14]);
        P.b(L, x, 0.868, 0.005, 0.34, 0.22, 0.03, 'metal', 0x2a2c30, [0.17, 0.11, 0.03]);
        screen(K, P, L, x, 0.878, 0.024, 0.31, 0.19, (i + (o.i || 0)) % 7, 3, 2);
        const S = K.body('dk_cable', { stick: true }); P.b(S, x + 0.15, 0.85, 0.24, 0.012, 0.012, 0.14, 'plastic', 0x111111, 1);
      }
      // タブレット(奥の列・小さなスタンド)
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * w / n, B = K.body('dk_tablet', { snd: 'tv_break' });
        P.b(B, x, 0.85, -0.22, 0.12, 0.02, 0.1, 'plastic', 0xe8e8e8, 1);
        P.b(B, x, 0.87, -0.26, 0.24, 0.32, 0.02, 'plastic', 0x1a1a1c, [0.12, 0.16, 0.02]);
        screen(K, P, B, x, 0.885, -0.248, 0.21, 0.29, (i + 3 + (o.i || 0)) % 7, 2, 3);
      }
    },
    // 電子レンジの山(低い台の上に 2段)。cols × 2
    dk_microIsland(K, P, o) {
      const cols = o.cols || 3, w = cols * 0.52 + 0.1, D = K.body('dk_island');
      P.b(D, 0, 0, 0, w, 0.08, 0.9, 'plastic', 0x2a2c30, [0.3, 0.08, 0.3]);
      P.b(D, 0, 0.08, 0, w, 0.22, 0.9, 'plastic', 0x2a6ad8, [0.2, 0.11, 0.3]);
      P.b(D, 0, 0.3, 0, w + 0.04, 0.03, 0.94, 'wood', 0xb89a74, [0.2, 0.03, 0.31]);
      for (const zz of [0.2, -0.22]) for (let r = 0; r < 2; r++) for (let i = 0; i < cols; i++) {
        const M = K.body('dk_micro', { snd: 'metal' }), x = -w / 2 + 0.05 + (i + 0.5) * 0.52, y = 0.33 + r * 0.32, c = pick([0xf2f2ee, 0x2a2c30, 0xc8cacc, 0xd84a3a]);
        P.b(M, x, y, zz, 0.5, 0.31, 0.4, 'metal', c, [0.17, 0.155, 0.2]);
        P.b(M, x - 0.06, y + 0.04, zz + 0.205, 0.32, 0.22, 0.012, 'glass', 0x2a3038, [0.16, 0.11, 0.012]);
        P.b(M, x + 0.17, y + 0.2, zz + 0.205, 0.1, 0.05, 0.008, 'screen', 0x50e0a0, 1);
        P.b(M, x + 0.17, y + 0.05, zz + 0.205, 0.08, 0.12, 0.02, 'plastic', 0x6a6c70, [0.08, 0.12, 0.02]);
      }
    },
    // スピーカー(床に立つ背の高い箱)
    dk_speaker(K, P, o) {
      const S = K.body('dk_speaker', { snd: 'speaker_blow' }), h = o.h || 1.15, c = o.c || 0x1a1a1c;
      P.b(S, 0, 0, 0, 0.36, 0.04, 0.4, 'metal', 0x2a2a2c, [0.18, 0.04, 0.2]);
      P.b(S, 0, 0.04, 0, 0.3, h, 0.36, 'wood', c, [0.15, h / 5, 0.18]);
      for (const [y, r] of [[h - 0.2, 0.08], [h - 0.48, 0.2], [h - 0.78, 0.2]]) {
        P.b(S, 0, 0.04 + y - r / 2, 0.185, r + 0.04, r + 0.04, 0.012, 'chrome', 0xb8bcc2, 1);
        P.b(S, 0, 0.04 + y - r / 2 + 0.02, 0.193, r, r, 0.012, 'rubber', 0x101012, 1);
        P.b(S, 0, 0.04 + y - 0.02, 0.2, 0.04, 0.04, 0.012, 'metal', 0x4a4c50, 1);
      }
    },
    // レジのカウンター(前 = +z が お客さん側)
    dk_register(K, P, o) {
      const w = o.w || 1.6, C = K.body('dk_register');
      P.b(C, 0, 0, 0, w, 0.1, 0.65, 'plastic', 0x2a2c30, [0.4, 0.1, 0.33]);
      P.b(C, 0, 0.1, 0, w, 0.85, 0.65, 'plastic', 0xf2f2ee, [0.2, 0.21, 0.22]);
      P.b(C, 0, 0.3, 0.33, w, 0.28, 0.02, 'plastic', 0xe8402a, [0.2, 0.14, 0.02]);
      P.b(C, 0, 0.95, 0, w + 0.06, 0.04, 0.72, 'wood', 0xb89a74, [0.2, 0.04, 0.24]);
      const R = K.body('dk_pos', { snd: 'tv_break' });
      P.b(R, -0.3, 0.99, -0.05, 0.4, 0.08, 0.35, 'plastic', 0x2a2c30, [0.2, 0.08, 0.17]);
      P.b(R, -0.3, 1.07, -0.1, 0.06, 0.18, 0.06, 'metal', 0x3a3c40, 1);
      P.b(R, -0.3, 1.25, -0.12, 0.36, 0.26, 0.03, 'plastic', 0x1a1a1c, [0.18, 0.13, 0.03]);
      screen(K, P, R, -0.3, 1.27, -0.103, 0.32, 0.22, 3, 3, 2);
      P.b(R, 0.25, 0.99, 0.1, 0.1, 0.03, 0.16, 'plastic', 0x1a1a1c, 1);
      P.b(R, 0.25, 1.02, 0.12, 0.07, 0.005, 0.06, 'screen', 0x80ffb0, 1);
      // 紙ぶくろの山
      const B = K.body('dk_bags'); P.b(B, 0.6, 0.99, -0.12, 0.28, 0.22, 0.14, 'paper', 0xe8402a, [0.14, 0.11, 0.14]); P.b(B, 0.6, 1.21, -0.12, 0.26, 0.06, 0.12, 'paper', 0xf6f6f4, 1);
    },
    // 天井からの たれ幕(色の帯だけ・文字なし)。top = 小梁の下
    dk_banner(K, P, o) {
      const B = K.body('dk_banner', { stick: true }), top = o.top, w = o.w || 1.4;
      for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) P.b(B, x, top - 0.7, 0, 0.03, 0.7, 0.03, 'metal', 0x6a6c70, [0.03, 0.35, 0.03]);
      P.b(B, 0, top - 1.2, 0, w, 0.5, 0.03, 'plastic', o.c || 0xe8402a, [0.25, 0.25, 0.03]);
      P.b(B, 0, top - 1.1, 0.018, w * 0.7, 0.12, 0.006, 'plastic', 0xffffff, [0.25, 0.12, 0.006]);
      P.b(B, 0, top - 0.92, 0.018, w * 0.5, 0.05, 0.006, 'plastic', 0xffd23a, [0.25, 0.05, 0.006]);
    },
    // 箱(家電の段ボール・色の帯つき)を積む
    dk_boxes(K, P, o) {
      let y = 0;
      for (let i = 0; i < (o.n || 3); i++) {
        const B = K.body('dk_box'), h = 0.4 + (i % 2) * 0.15, w = 0.8 - i * 0.08;
        P.b(B, 0, y, 0, w, h, 0.6, 'paper', 0xd8c8a8, [0.2, h / 2, 0.2]);
        P.b(B, 0, y + h * 0.3, 0.302, w * 0.8, h * 0.3, 0.004, 'paper', pick([0x2a6ad8, 0xe8402a, 0x3aa84a]), [0.2, h * 0.3, 0.004]);
        y += h;
      }
    },
  },
  items: [
    // つきあたり: テレビの壁(下の列は台の上・上の2列は壁かけ)
    ['dk_tvwall', 0, -9.5, 0],
    ['dk_tv', -2.62, -9.27, 0, { y: 0.52, w: 1.45, h: 0.86, stand: true, pic: 0 }],
    ['dk_tv', 0, -9.27, 0, { y: 0.52, w: 2.5, h: 1.42, stand: true, pic: 1 }],
    ['dk_tv', 2.62, -9.27, 0, { y: 0.52, w: 1.45, h: 0.86, stand: true, pic: 2 }],
    ['dk_speaker', -1.55, -9.25, 0, { y: 0.52, h: 1.0 }], ['dk_speaker', 1.55, -9.25, 0, { y: 0.52, h: 1.0 }],
    ['dk_tv', -2.7, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 4 }], ['dk_tv', -0.9, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 5 }],
    ['dk_tv', 0.9, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 3 }], ['dk_tv', 2.7, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 6 }],
    // 左: 冷蔵庫の列(通路を向く) / 右: 洗濯機と乾燥機の列
    ['dk_fridge', -2.15, -4.05, 1, { c: 0xd0d2d4 }], ['dk_fridge', -2.15, -4.83, 1, { c: 0xf4f4f2, mat: 'plastic', pop: 0xe8402a }],
    ['dk_fridge', -2.15, -5.61, 1, { c: 0x1e1f22, mat: 'paint' }], ['dk_fridge', -2.15, -7.25, 1, { c: 0x8a9aa6, mat: 'paint', pop: 0x3aa84a }],
    ['dk_fridge', -2.15, -8.03, 1, { c: 0xe8dcc8, mat: 'paint', h: 1.7 }],
    ['dk_washer', 2.17, -3.95, 3, { top: 0xe8e8e6 }], ['dk_washer', 2.17, -4.6, 3, { c: 0xdcdee2, pop: 0xffd23a }],
    ['dk_washer', 2.17, -5.25, 3, { c: 0x3a3c40, top: 0x3a3c40 }], ['dk_washer', 2.17, -7.0, 3, { top: 0xf4f4f2 }],
    ['dk_washer', 2.17, -7.65, 3, { c: 0xc8d4e0 }], ['dk_washer', 2.17, -8.3, 3, { c: 0xf4f4f2, top: 0xf4f4f2 }],
    // 柱の間: 段ボールの山
    ['dk_boxes', -2.2, -6.4, 1, { n: 3 }], ['dk_boxes', 2.22, -6.15, 3, { n: 2 }],
    // まん中の島: 低い台にスピーカー
    ['dk_microIsland', 0, -5.6, 0, { cols: 4 }],
    // 手前: 展示台とレジ
    ['dk_table', -0.4, -2.85, 0, { w: 1.3, d: 0.75 }],
    ['dk_register', 1.4, -3.05, 0, { w: 1.3 }],
    ['dk_speaker', -1.35, -2.7, 0, { h: 1.15 }],
    // たれ幕
    ['dk_banner', -2.2, -4.3, 0, { top: 3.9, c: 0xe8402a }], ['dk_banner', 2.2, -4.3, 0, { top: 3.9, c: 0x2a6ad8 }],
  ],
};
