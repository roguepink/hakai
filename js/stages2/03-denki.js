// 3面「家電の売り場」(v2・エリア制)。ブランド名・ロゴ・文字は なし。
//   エリア1 売り場: 通路の左に冷蔵庫、右に洗濯機、つきあたりに大きなテレビの壁(▼大きいテレビ・電子レンジの山)。
//   エリア2 奥の在庫置き場(まっすぐ前へ): 金属の棚に小さな家電の箱、大きい箱の山(▼)、修理台(▼)、かご車。
//   エリア3 ゲーム機売り場(左を向く): 暗い部屋に光る大画面、試遊台2台(▼)、ガラスのショーケース(▼)、ゲーム用のいす。
//   エリア4 照明売り場(奥へ): 光る輪のシャンデリア(▼)、電球の壁(▼)、つりさげ照明・床の照明・スタンド。
//   エリア5 キッチンのショールーム(右へ・さいご): システムキッチン(▼)、食器棚(▼ お皿の山)、大きい冷蔵庫、アイランド、ダイニング。
//   カメラに映らない物・飾りは { free: true }(こわせるが「のこり○個」に数えない)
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
  // 7〜9: ゲームの画面(四角い点で描いた 横スクロールの景色・宇宙・レース)
  (u, v) => v < 0.14 ? (((u * 16) | 0) % 2 ? 0x9a5a28 : 0x8a4a20) : v < 0.19 ? 0x3ab84a : (u > 0.3 && u < 0.5 && v > 0.46 && v < 0.55) ? 0xd8882a
    : Math.hypot(u - 0.4, v - 0.68) < 0.035 ? 0xffd040 : (u > 0.72 && u < 0.82 && v < 0.42) ? 0x2ac04a : (u > 0.12 && u < 0.18 && v < 0.3) ? 0xe83a3a
    : (v > 0.76 && (u * 3) % 1 < 0.35) ? 0xffffff : 0x5a9cff,
  (u, v) => Math.hypot(u - 0.5, v - 0.3) < 0.08 ? 0x40e0ff : (((u * 37 + v * 53) * 7) % 1 < 0.06 ? 0xffffff : (Math.hypot(u - 0.75, v - 0.75) < 0.12 ? 0xe86a3a : 0x0a0a28)),
  (u, v) => v > 0.62 ? 0xff9a50 : Math.abs(u - 0.5) < 0.12 + (0.62 - v) * 0.6 ? ((((v * 10) | 0) % 2 && Math.abs(u - 0.5) < 0.015) ? 0xffffff : 0x3a3a40) : 0x3a8a3a,
];
// 画面(cols × rows のかたまりで絵を描く)。cx,cz = 物の中の中心、y0 = 下、w,h = 大きさ、pic = 絵の番号
function screen(K, P, B, cx, y0, cz, w, h, pic, cols, rows) {
  const f = PICS[pic % PICS.length];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const c = f((i + 0.5) / cols, (j + 0.5) / rows);
    P.b(B, cx - w / 2 + (i + 0.5) * w / cols, y0 + j * h / rows, cz, w / cols, h / rows, 0.008, 'screen', c, 1);
  }
}

// 寝かせた円(x-z の面)= 八角形に近い板。y0 = 下の高さ(エリア4・5の 照明・なべ などに使う)
function dkDisk(P, B, cx, y0, cz, r, h, mat, col) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, [w > 0.7 ? w / 2 : w, h, bw * r + 0.002]);
  }
}

export default {
  id: 'v2-denki', no: 3,
  title: '家電の売り場', sub: '売り場 → 在庫 → ゲーム → 照明 → キッチン',
  color: '#2a5a7a', hp: 1.12, backdrop: 'day', starTime: 15,
  camera: { pos: [0, 1.64, -0.3], look: [0, 1.5, -9] },
  light: { sky: '#f4f8ff', ground: '#8a8680', skyPower: 0.72, sunPower: 0.3, sunColor: '#fff6e8', sun: [0.2, 1, 0.6], bg: '#cfe2f2',
    points: [{ pos: [0, 3.2, -4.0], color: '#ffffff', power: 5, distance: 10 }, { pos: [0, 2.4, -7.8], color: '#dceaff', power: 6, distance: 7 }] },
  spot: { pos: [0, 3.7, -3.0], target: [0, 0.8, -8.0], power: 50, angle: 1.0 },
  blast: 0.38,
  bgm: { tempo: 124, key: 'C', mood: 'light' },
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
    // ---------- エリア2: 奥の在庫置き場 ----------
    // 金属の棚(4段)に 小さな家電の箱(炊飯器・ポット・トースターなど 色の帯つき)
    dk_shelving(K, P, o) {
      const w = o.w || 1.5, h = 2.2, d = 0.5, S = K.body('dk_shelving', { snd: 'metal' });
      for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) for (const z of [-d / 2 + 0.02, d / 2 - 0.02]) P.b(S, x, 0, z, 0.04, h, 0.04, 'metal', 0x7a8088, [0.04, h / 4, 0.04]);
      const ys = [0.1, 0.8, 1.5, 2.15];
      for (const y of ys) { P.b(S, 0, y, 0, w, 0.03, d, 'metal', 0x9aa0a8, [0.3, 0.03, 0.25]); P.b(S, 0, y - 0.04, d / 2 - 0.01, w, 0.04, 0.02, 'metal', 0x6a7078, [0.3, 0.04, 0.02]); }
      const COL = [0x2a6ad8, 0xe8402a, 0x3aa84a, 0xf0b020, 0x8a4ad8, 0x2aa8c8];
      for (let k = 0; k < 3; k++) {
        let x = -w / 2 + 0.06; const top = ys[k] + 0.03, gap = ys[k + 1] - 0.04 - top;
        while (x < w / 2 - 0.25) {
          const bw = 0.2 + rnd() * 0.14, bh = Math.min(gap - 0.06, 0.22 + rnd() * 0.22), B = K.body('dk_sbox', { snd: 'paper' }), c = pick(COL);
          if (x + bw > w / 2 - 0.05) break;
          P.b(B, x + bw / 2, top, 0, bw, bh, 0.34, 'paper', rnd() < 0.5 ? 0xeae4d6 : 0xd8c8a8, [bw / 2, bh / 2, 0.17]);
          P.b(B, x + bw / 2, top + bh * 0.25, 0.172, bw * 0.9, bh * 0.45, 0.004, 'paper', c, 1);
          P.b(B, x + bw / 2, top + bh * 0.33, 0.176, bw * 0.45, bh * 0.25, 0.004, 'paper', 0xf6f6f2, 1);
          P.b(B, x + bw / 2, top + bh - 0.004, 0, bw * 0.98, 0.006, 0.06, 'paper', 0xc8a870, 1);   // テープ
          x += bw + 0.025;
        }
      }
      const L = K.body('dk_shelfTag', { stick: true }); for (let k = 0; k < 3; k++) P.b(L, -w / 4, ys[k] - 0.035, d / 2 + 0.002, 0.14, 0.03, 0.006, 'paper', [0xffd23a, 0x6ad0ff, 0xff8a6a][k], 1);
    },
    // 手前の 低い たな(小さな家電: ケトル・ドライヤーの箱・炊飯器)。背の低い 両面の たな
    dk_gondola(K, P, o) {
      const w = o.w || 1.3, d = 0.6, S = K.body('dk_gondola', { snd: 'metal' });
      P.b(S, 0, 0, 0, w, 0.1, d, 'metal', 0x3a3c40, [0.33, 0.1, 0.3]);                                   // 台
      P.b(S, 0, 0.1, -d / 2 + 0.04, w - 0.08, 0.72, 0.04, 'metal', 0xe8e8e6, [0.3, 0.24, 0.04]);           // 背の板
      for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) P.b(S, x, 0.1, 0, 0.04, 0.72, d, 'metal', 0xd2d4d8, [0.04, 0.24, 0.3]);   // 横の板
      P.b(S, 0, 0.42, 0, w - 0.06, 0.03, d - 0.02, 'metal', 0xdcdee2, [0.33, 0.03, 0.29]);               // 中の たな板
      P.b(S, 0, 0.8, 0, w, 0.03, d, 'metal', 0xdcdee2, [0.33, 0.03, 0.3]);                             // 上の たな板
      P.b(S, 0, 0.37, d / 2 - 0.02, w - 0.06, 0.06, 0.03, 'plastic', 0xffd23a, [0.33, 0.06, 0.03]);       // 値札の レール(黄色)
      P.b(S, 0, 0.75, d / 2 - 0.02, w - 0.06, 0.06, 0.03, 'plastic', 0xffd23a, [0.33, 0.06, 0.03]);
      const COL = [0xe8402a, 0x2a6ad8, 0xf6f6f2, 0x3aa84a, 0x2a2c30, 0xf0b020];
      for (let k = 0; k < 2; k++) {
        const top = [0.1, 0.45][k]; let x = -w / 2 + 0.1, i = k;
        while (x < w / 2 - 0.22) {
          const c = COL[(i * 7 + k * 3) % COL.length], B = K.body('dk_small', { snd: i % 3 === 1 ? 'paper' : 'plastic' });
          if (i % 3 === 0) {   // ケトル
            P.b(B, x + 0.09, top, 0.04, 0.18, 0.2, 0.18, 'plastic', c, [0.09, 0.1, 0.09]);
            P.b(B, x + 0.09, top + 0.2, 0.04, 0.12, 0.03, 0.12, 'plastic', 0x2a2c30, 1);
            P.b(B, x + 0.17, top + 0.05, 0.04, 0.04, 0.14, 0.05, 'plastic', 0x2a2c30, 1);
            x += 0.26;
          } else if (i % 3 === 1) {   // 箱(ドライヤー・ミキサー)
            P.b(B, x + 0.11, top, 0, 0.22, 0.28, 0.3, 'paper', 0xeae4d6, [0.11, 0.14, 0.15]);
            P.b(B, x + 0.11, top + 0.07, 0.152, 0.18, 0.13, 0.006, 'paper', c, 1);
            P.b(B, x + 0.11, top + 0.22, 0.152, 0.14, 0.04, 0.006, 'paper', 0x2a2c30, 1);
            x += 0.27;
          } else {   // 炊飯器
            P.b(B, x + 0.12, top, 0.04, 0.24, 0.18, 0.22, 'plastic', c === 0x2a2c30 ? 0xf6f6f2 : c, [0.12, 0.09, 0.11]);
            P.b(B, x + 0.12, top + 0.18, 0.04, 0.22, 0.04, 0.2, 'plastic', 0x3a3c40, 1);
            P.b(B, x + 0.12, top + 0.08, 0.152, 0.1, 0.05, 0.006, 'led', 0x60d0ff, 1);
            x += 0.29;
          }
          i++;
        }
      }
      const T = K.body('dk_gondolaTag', { stick: true });
      for (let k = 0; k < 4; k++) P.b(T, -w / 2 + 0.18 + k * (w - 0.36) / 3, 0.38, d / 2 - 0.01, 0.12, 0.04, 0.02, 'paper', 0xffffff, 1);
    },
    // 木のパレット
    dk_pallet(K, P, o) {
      const w = o.w || 1.2, d = o.d || 1.0, B = K.body('dk_pallet', { snd: 'wood' }), c = 0xb08a58;
      for (const x of [-w / 2 + 0.06, 0, w / 2 - 0.06]) P.b(B, x, 0, 0, 0.1, 0.1, d, 'wood', c - 0x101008, [0.1, 0.1, 0.33]);
      for (let i = 0; i < 7; i++) P.b(B, 0, 0.1, -d / 2 + 0.07 + i * (d - 0.14) / 6, w, 0.025, 0.1, 'wood', i % 2 ? c : c + 0x080604, [0.3, 0.025, 0.1]);
    },
    // 大きい家電の箱(テレビ・冷蔵庫の絵の色の板・テープ・われもの注意の札・上向きの矢印・バーコード)
    dk_bigbox(K, P, o) {
      const w = o.w || 1.1, h = o.h || 0.72, d = o.d || 0.9, B = K.body('dk_bigbox', { snd: 'paper', landSnd: 'heavy_land' }), c = o.c || 0x2a6ad8;
      P.b(B, 0, 0, 0, w, h, d, 'paper', 0xd8c4a0, [w / 3, h / 2, d / 3]);
      P.b(B, 0, h * 0.18, d / 2 + 0.002, w * 0.86, h * 0.64, 0.004, 'paper', c, [w * 0.43, h * 0.32, 0.004]);
      P.b(B, -w * 0.1, h * 0.28, d / 2 + 0.003, w * 0.5, h * 0.42, 0.006, 'paper', 0x101014, [w * 0.25, h * 0.21, 0.004]);   // 絵(黒い画面)
      P.b(B, -w * 0.1, h * 0.31, d / 2 + 0.004, w * 0.44, h * 0.36, 0.008, 'paper', pick([0x5a9cff, 0xff9a50, 0x3ab84a]), [w * 0.22, h * 0.18, 0.004]);
      P.b(B, w * 0.32, h * 0.62, d / 2 + 0.003, 0.12, 0.1, 0.006, 'paper', 0xff7a1a, 1);   // われもの注意(文字なし)
      for (let k = 0; k < 2; k++) { P.b(B, w * 0.28 + k * 0.08, h * 0.3, d / 2 + 0.003, 0.02, 0.14, 0.006, 'paper', 0x1a1a1a, 1); P.b(B, w * 0.28 + k * 0.08, h * 0.44, d / 2 + 0.003, 0.05, 0.03, 0.006, 'paper', 0x1a1a1a, 1); }
      for (let k = 0; k < 4; k++) P.b(B, w * 0.3 + k * 0.026, h * 0.08, d / 2 + 0.003, 0.014, 0.07, 0.006, 'paper', 0x111111, 1);   // バーコード
      P.b(B, 0, h, 0, 0.1, 0.006, d, 'paper', 0xc8a870, 1);   // テープ
    },
    // 修理台(鉄の脚・木の天板・穴あきボードに道具・あけたテレビ・電気の測る道具・アームのライト・部品の小箱)。前 = +z
    dk_bench(K, P, o) {
      const w = 1.8, d = 0.7, T = K.body('dk_bench', { snd: 'metal' });
      for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) { P.b(T, x, 0, d / 2 - 0.04, 0.05, 0.86, 0.05, 'metal', 0x4a5058, [0.05, 0.29, 0.05]); P.b(T, x, 0, -d / 2 + 0.04, 0.05, 2.0, 0.05, 'metal', 0x4a5058, [0.05, 0.25, 0.05]); }
      P.b(T, 0, 0.18, 0, w, 0.03, d, 'metal', 0x5a6068, [0.3, 0.03, 0.35]);   // 下の段
      P.b(T, 0, 0.86, 0, w, 0.05, d, 'wood', 0xa8865c, [0.3, 0.05, 0.35]);    // 天板
      P.b(T, 0, 0.6, d / 2 - 0.02, w - 0.1, 0.26, 0.04, 'metal', 0x2a6ad8, [0.3, 0.13, 0.04]);   // 前の 引き出し
      for (let k = 0; k < 3; k++) P.b(T, -0.55 + k * 0.55, 0.72, d / 2, 0.18, 0.02, 0.03, 'chrome', 0xc8ccd0, 1);
      P.b(T, 0, 0.95, -d / 2 + 0.035, w - 0.06, 1.0, 0.02, 'paint', 0xc8b89a, [0.3, 0.25, 0.02]);   // 穴あきボード
      for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) P.b(T, -0.78 + i * 0.12, 1.0 + j * 0.16, -d / 2 + 0.047, 0.012, 0.012, 0.004, 'paint', 0x6a5a44, 1);
      const G = K.body('dk_tools', { stick: true, snd: 'metal' }), zt = -d / 2 + 0.06;
      P.b(G, -0.7, 1.35, zt, 0.04, 0.32, 0.03, 'wood', 0x9a6a3a, 1); P.b(G, -0.7, 1.67, zt, 0.14, 0.05, 0.04, 'metal', 0x3a3c40, 1);   // かなづち
      for (let k = 0; k < 4; k++) P.b(G, -0.45 + k * 0.08, 1.3 + k * 0.03, -d / 2 + 0.052, 0.025, 0.24 + k * 0.04, 0.014, 'chrome', 0xb8bcc2, 1);   // スパナ
      for (let k = 0; k < 4; k++) { P.b(G, 0.05 + k * 0.08, 1.45, zt, 0.03, 0.12, 0.03, 'plastic', [0xe8402a, 0xf0b020, 0x2a6ad8, 0x3aa84a][k], 1); P.b(G, 0.05 + k * 0.08, 1.27, -d / 2 + 0.052, 0.014, 0.18, 0.014, 'chrome', 0xc8ccd0, 1); }   // ドライバー
      P.b(G, 0.55, 1.2, zt, 0.4, 0.3, 0.04, 'metal', 0xe8b020, 1);   // 電線の巻き(黄)
      P.b(G, 0.55, 1.28, zt + 0.02, 0.18, 0.14, 0.03, 'rubber', 0x2a2a2e, 1);
      // あけたテレビ(画面を下に・中の緑の基板と黒い部品)
      const V = K.body('dk_opentv', { snd: 'tv_break' });
      P.b(V, -0.35, 0.91, 0.03, 0.9, 0.05, 0.55, 'plastic', 0x15161a, [0.3, 0.05, 0.27]);
      P.b(V, -0.35, 0.96, 0.03, 0.6, 0.012, 0.36, 'plastic', 0x2a8a4a, [0.2, 0.012, 0.18]);
      for (let k = 0; k < 6; k++) P.b(V, -0.55 + (k % 3) * 0.17, 0.972, -0.08 + ((k / 3) | 0) * 0.16, 0.09, 0.03, 0.07, 'plastic', k === 2 ? 0xd8b24a : 0x111111, 1);
      // 測る道具(黄色・小さい画面)と はんだごての台・部品の小箱
      const M = K.body('dk_meter', { snd: 'plastic' }); P.b(M, 0.35, 0.91, 0.12, 0.16, 0.06, 0.26, 'plastic', 0xf0c020, 1); P.b(M, 0.35, 0.97, 0.06, 0.1, 0.006, 0.08, 'screen', 0x9ad0a0, 1); P.b(M, 0.35, 0.97, 0.17, 0.05, 0.02, 0.05, 'plastic', 0x2a2a2e, 1);
      const R = K.body('dk_bins', { snd: 'plastic' }); for (let k = 0; k < 5; k++) P.b(R, 0.25 + k * 0.12, 0.91, -0.22, 0.1, 0.08, 0.14, 'plastic', [0xe8402a, 0x2a6ad8, 0xf0b020, 0x3aa84a, 0x8a4ad8][k], 1);
      const A = K.body('dk_armlamp', { snd: 'metal' }); P.b(A, 0.75, 0.91, -0.2, 0.14, 0.03, 0.14, 'metal', 0x2a2c30, 1); P.b(A, 0.75, 0.94, -0.2, 0.025, 0.45, 0.025, 'metal', 0x2a2c30, 1);
      P.b(A, 0.66, 1.36, -0.2, 0.2, 0.025, 0.025, 'metal', 0x2a2c30, 1); P.b(A, 0.56, 1.28, -0.2, 0.12, 0.1, 0.1, 'metal', 0x2a2c30, 1); P.b(A, 0.56, 1.27, -0.2, 0.09, 0.012, 0.07, 'lamp', 0xfff2c8, 1);
    },
    // かご車(鉄のあみ・車輪)に 立てた薄いテレビの箱
    dk_cage(K, P, o) {
      const w = 0.8, d = 0.62, h = 1.7, C = K.body('dk_cage', { snd: 'metal' });
      for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) for (const z of [-d / 2 + 0.08, d / 2 - 0.08]) P.b(C, x, 0, z, 0.08, 0.1, 0.08, 'rubber', 0x1a1a1c, 1);
      P.b(C, 0, 0.1, 0, w, 0.04, d, 'metal', 0x8a9098, [0.27, 0.04, 0.31]);
      for (const x of [-w / 2 + 0.015, w / 2 - 0.015]) {
        for (let k = 0; k < 6; k++) P.b(C, x, 0.14, -d / 2 + 0.02 + k * (d - 0.04) / 5, 0.02, h - 0.14, 0.015, 'metal', 0xa8aeb6, [0.02, 0.4, 0.015]);
        for (let k = 0; k < 4; k++) P.b(C, x, 0.5 + k * 0.38, 0, 0.025, 0.02, d, 'metal', 0xa8aeb6, [0.025, 0.02, 0.31]);
      }
      for (let k = 0; k < 5; k++) P.b(C, -w / 2 + 0.02 + k * (w - 0.04) / 4, 0.14, -d / 2 + 0.015, 0.015, h - 0.14, 0.02, 'metal', 0xa8aeb6, [0.015, 0.4, 0.02]);
      for (let k = 0; k < 4; k++) P.b(C, 0, 0.5 + k * 0.38, -d / 2 + 0.015, w, 0.02, 0.025, 'metal', 0xa8aeb6, [0.27, 0.02, 0.025]);
      for (let i = 0; i < 4; i++) {
        const B = K.body('dk_tvbox', { snd: 'paper' }), z = -0.2 + i * 0.13, hh = 0.95 - i * 0.12;
        P.b(B, 0, 0.14, z, 0.72, hh, 0.11, 'paper', 0xd8c4a0, [0.24, hh / 3, 0.11]);
        P.b(B, 0, 0.14 + hh * 0.2, z + 0.057, 0.6, hh * 0.6, 0.004, 'paper', pick([0x2a6ad8, 0x1a1a1e, 0xe8402a]), [0.3, hh * 0.3, 0.004]);
      }
    },
    // 床の黄色い線(歩く所)・鉄のとびら
    dk_floorLine(K, P, o) { const L = K.body('dk_line', { stick: true, cnt: false }); P.b(L, 0, -0.012, 0, o.w || 0.1, 0.02, o.len || 6, 'paint', 0xe8c020, [0.1, 0.02, 0.5]); },
    dk_door(K, P) {
      const D = K.body('dk_door', { stick: true, snd: 'metal' });
      P.b(D, 0, 0, 0.02, 1.1, 2.15, 0.04, 'metal', 0x6a7a8a, [0.37, 0.36, 0.04]);
      P.b(D, 0, 2.15, 0.02, 1.2, 0.08, 0.06, 'metal', 0x4a5058, [0.4, 0.08, 0.06]);
      P.b(D, 0.42, 1.0, 0.055, 0.12, 0.03, 0.04, 'chrome', 0xc8ccd0, 1);
      P.b(D, 0, 1.4, 0.045, 0.3, 0.4, 0.008, 'glass', 0x9ab8c8, 1);
      P.b(D, 0, 2.23, 0.04, 0.34, 0.12, 0.04, 'lamp', 0x3ae07a, 1);   // 非常口の みどりの明かり(絵なし)
    },

    // ---------- エリア3: ゲーム機売り場 ----------
    // 奥の壁: 黒い板・光る大画面(ガラスは細かく割れる)・上下の光る線・左右の色の絵
    dk_gwall(K, P, o) {
      const w = o.w || 4.8, W = K.body('dk_gpanel', { stick: true, snd: 'plastic' });
      P.b(W, 0, 0.1, 0.02, w, 3.0, 0.04, 'plastic', 0x14141c, [0.3, 0.3, 0.04]);
      P.b(W, 0, 0.12, 0.05, w, 0.04, 0.03, 'led', 0x3ad8ff, [0.4, 0.04, 0.03]);
      P.b(W, 0, 3.02, 0.05, w, 0.04, 0.03, 'led', 0xff3aa8, [0.4, 0.04, 0.03]);
      for (const x of [-w / 2 + 0.55, w / 2 - 0.55]) {   // 左右の絵(色の四角と丸)
        P.b(W, x, 1.35, 0.045, 0.82, 1.2, 0.02, 'paint', 0x22223a, [0.27, 0.3, 0.02]);
        const pal = x < 0 ? [0xff3aa8, 0xffd040, 0x3ad8ff] : [0x7a4aff, 0x3ae07a, 0xff7a3a];
        for (let k = 0; k < 3; k++) P.b(W, x - 0.25 + k * 0.25, 1.5 + (k % 2) * 0.35, 0.058, 0.2, 0.2, 0.006, 'paint', pal[k], 1);
        P.b(W, x, 1.42, 0.058, 0.6, 0.05, 0.006, 'paint', 0xffffff, 1);
      }
      const T = K.body('dk_bigscreen', { stick: true, snd: 'tv_break', once: 'electric_big' }), sw = o.sw || 2.6, sh = 1.48;
      P.b(T, 0, 1.0, 0.06, sw + 0.1, sh + 0.1, 0.06, 'plastic', 0x0a0a0c, [0.3, 0.3, 0.06]);
      screen(K, P, T, 0, 1.05, 0.094, sw, sh, 7, Math.round(sw / 0.13), Math.round(sh / 0.13));
      const G = K.body('dk_bigglass', { shatter: true, stick: true, once: 'glass_fine' }); P.b(G, 0, 1.05, 0.102, sw, sh, 0.008, 'glass', 0xa8c8e0, [0.1, 0.1, 0.01]);
    },
    // 試遊台(白い台・上にテレビとゲーム機・手前にコントローラー)。前 = +z
    dk_kiosk(K, P, o) {
      const S = K.body('dk_kiosk', { snd: 'plastic' }), band = o.c || 0xff3aa8;
      P.b(S, 0, 0, 0, 0.74, 0.06, 0.54, 'plastic', 0x111114, [0.37, 0.06, 0.27]);
      P.b(S, 0, 0.06, 0, 0.62, 0.94, 0.42, 'plastic', 0xf2f2f0, [0.2, 0.235, 0.21]);
      P.b(S, 0, 0.5, 0.212, 0.62, 0.12, 0.01, 'plastic', band, [0.2, 0.12, 0.01]);
      P.b(S, 0, 0.08, 0.212, 0.5, 0.03, 0.01, 'led', band, [0.25, 0.03, 0.01]);
      P.b(S, 0, 1.0, 0, 0.74, 0.04, 0.54, 'plastic', 0x1a1a20, [0.25, 0.04, 0.27]);
      const T = K.body('dk_ktv', { snd: 'tv_break' }), tw = 0.96, th = 0.56;
      P.b(T, 0, 1.04, -0.14, 0.3, 0.02, 0.18, 'metal', 0x3a3c40, 1); P.b(T, 0, 1.06, -0.16, 0.06, 0.12, 0.04, 'metal', 0x3a3c40, 1);
      P.b(T, 0, 1.18, -0.16, tw, th, 0.04, 'plastic', 0x0e0f11, [0.24, 0.19, 0.04]);
      screen(K, P, T, 0, 1.21, -0.138, tw - 0.06, th - 0.06, o.pic || 8, 9, 5);
      const G = K.body('dk_ktvglass', { shatter: true, stick: true }); P.b(G, 0, 1.21, -0.128, tw - 0.06, th - 0.06, 0.008, 'glass', 0xa8c8e0, [0.1, 0.1, 0.008]);
      const C = K.body('dk_console', { snd: 'plastic' }); P.b(C, 0.25, 1.04, 0.06, 0.18, 0.26, 0.28, 'plastic', o.cc || 0xf2f2f0, [0.09, 0.13, 0.14]); P.b(C, 0.25, 1.06, 0.2, 0.12, 0.012, 0.004, 'led', 0x3ad8ff, 1);
      const J = K.body('dk_pad', { snd: 'plastic' }), jc = o.pc || 0x2a2c34;   // コントローラー(にぎり2つ・色のボタン)
      P.b(J, -0.12, 1.04, 0.14, 0.2, 0.035, 0.1, 'plastic', jc, 1); P.b(J, -0.2, 1.04, 0.19, 0.05, 0.03, 0.06, 'plastic', jc, 1); P.b(J, -0.04, 1.04, 0.19, 0.05, 0.03, 0.06, 'plastic', jc, 1);
      for (let k = 0; k < 4; k++) P.b(J, -0.07 + (k % 2) * 0.025, 1.075, 0.125 + ((k / 2) | 0) * 0.025, 0.016, 0.006, 0.016, 'plastic', [0xe83a3a, 0x3ae07a, 0x3a8aff, 0xffd040][k], 1);
      P.b(J, -0.17, 1.075, 0.14, 0.03, 0.01, 0.03, 'rubber', 0x111111, 1);
    },
    // ガラスのショーケース(下は白い棚・上はガラスの箱で 細かく割れる。中に ゲーム機・携帯ゲーム・コントローラー)。前 = +z
    dk_showcase(K, P, o) {
      const w = o.w || 2.0, d = 0.6, B = K.body('dk_case', { snd: 'wood' });
      P.b(B, 0, 0, 0, w, 0.08, d, 'plastic', 0x111114, [0.4, 0.08, 0.3]);
      const bh = o.bh || 0.86;   // 下の棚の高さ
      P.b(B, 0, 0.08, 0, w, bh - 0.08, d, 'plastic', 0xf2f2f0, [0.25, 0.26, 0.3]);
      P.b(B, 0, bh - 0.16, d / 2 + 0.002, w, 0.03, 0.006, 'led', 0x7a4aff, [0.4, 0.03, 0.006]);
      for (let k = 0; k < 4; k++) P.b(B, -w / 2 + w / 8 + k * w / 4, 0.14, d / 2 + 0.002, w / 4 - 0.04, bh - 0.36, 0.006, 'plastic', 0xe6e6e4, [0.25, 0.3, 0.006]);
      P.b(B, 0, bh, 0, w, 0.02, d, 'plastic', 0x1a1a22, [0.3, 0.02, 0.3]);
      const gy = bh + 0.02, gh = o.gh || 0.42, G = K.body('dk_caseglass', { shatter: true, stick: true, once: 'glass_fine' });
      P.b(G, 0, gy, d / 2 - 0.01, w, gh, 0.02, 'glass', 0xb8d8e8, [0.1, 0.1, 0.02]);
      P.b(G, 0, gy, -d / 2 + 0.01, w, gh, 0.02, 'glass', 0xb8d8e8, [0.1, 0.1, 0.02]);
      for (const x of [-w / 2 + 0.01, w / 2 - 0.01]) P.b(G, x, gy, 0, 0.02, gh, d - 0.04, 'glass', 0xb8d8e8, [0.02, 0.1, 0.1]);
      P.b(G, 0, gy + gh, 0, w, 0.02, d, 'glass', 0xb8d8e8, [0.1, 0.02, 0.1]);
      const E = K.body('dk_caseedge', { stick: true }); for (const x of [-w / 2 + 0.01, w / 2 - 0.01]) for (const z of [-d / 2 + 0.01, d / 2 - 0.01]) P.b(E, x, gy, z, 0.024, gh, 0.024, 'chrome', 0xc8ccd0, 1);
      const n = Math.round(w / 0.4);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * w / n, I = K.body('dk_citem', { snd: 'plastic' }), k = i % 3;
        if (k === 0) { P.b(I, x, gy, 0, 0.26, 0.06, 0.2, 'plastic', pick([0xf2f2f0, 0x1a1a1e]), 1); P.b(I, x, gy + 0.06, -0.04, 0.24, 0.16, 0.03, 'plastic', 0x2a2a30, 1); P.b(I, x, gy + 0.07, -0.024, 0.2, 0.12, 0.004, 'screen', pick([0x5a9cff, 0xff9a50, 0x3ab84a]), 1); }
        else if (k === 1) { P.b(I, x, gy, 0.02, 0.3, 0.04, 0.12, 'plastic', pick([0xe83a3a, 0x3a8aff, 0xffd040]), 1); P.b(I, x, gy + 0.04, 0.02, 0.16, 0.005, 0.09, 'screen', 0x40c0ff, 1); }
        else { P.b(I, x - 0.06, gy, 0.0, 0.16, 0.035, 0.1, 'plastic', 0x2a2c34, 1); P.b(I, x + 0.1, gy, 0.0, 0.1, 0.2, 0.14, 'plastic', 0xf2f2f0, 1); P.b(I, x + 0.1, gy + 0.2, 0.0, 0.04, 0.008, 0.03, 'led', 0x3ad8ff, 1); }
        P.b(I, x, gy, d / 2 - 0.07, 0.08, 0.03, 0.04, 'paper', 0xffd23a, 1);   // 値札
      }
    },
    // ゲーム用のいす(星形の脚・車輪・高い背もたれに色の線)。前 = +z
    dk_gchair(K, P, o) {
      const C = K.body('dk_gchair', { snd: 'soft' }), c = o.c || 0xe8302a, k = 0x18181c;
      P.b(C, 0, 0, 0, 0.62, 0.06, 0.08, 'rubber', k, 1); P.b(C, 0, 0, 0, 0.08, 0.06, 0.62, 'rubber', k, 1);
      P.b(C, 0, 0.06, 0, 0.56, 0.04, 0.07, 'metal', 0x2a2a2e, 1); P.b(C, 0, 0.06, 0, 0.07, 0.04, 0.56, 'metal', 0x2a2a2e, 1);
      P.b(C, 0, 0.1, 0, 0.06, 0.32, 0.06, 'chrome', 0xb8bcc2, 1);
      P.b(C, 0, 0.42, 0, 0.56, 0.12, 0.54, 'fabric', k, [0.28, 0.12, 0.27]);
      P.b(C, 0, 0.54, 0.02, 0.36, 0.03, 0.44, 'fabric', c, 1);
      for (const x of [-0.29, 0.29]) { P.b(C, x, 0.54, 0.02, 0.06, 0.2, 0.06, 'plastic', k, 1); P.b(C, x, 0.74, 0.02, 0.08, 0.03, 0.26, 'plastic', 0x2a2a2e, 1); }
      P.b(C, 0, 0.54, -0.24, 0.54, 0.86, 0.1, 'fabric', k, [0.27, 0.29, 0.1]);
      P.b(C, -0.17, 0.6, -0.185, 0.06, 0.74, 0.012, 'fabric', c, 1); P.b(C, 0.17, 0.6, -0.185, 0.06, 0.74, 0.012, 'fabric', c, 1);
      P.b(C, 0, 1.4, -0.24, 0.4, 0.14, 0.1, 'fabric', k, 1); P.b(C, 0, 1.18, -0.17, 0.26, 0.1, 0.06, 'fabric', c, 1);
    },
    // 天井から さげた 光る輪(飾り)。top = 天井の板の下
    dk_ring(K, P, o) {
      const R = K.body('dk_ring', { stick: true, lamp: true }), top = o.top, r = o.r || 0.7;
      for (const x of [-r, r]) P.b(R, x, top - 0.61, 0, 0.012, 0.61, 0.012, 'metal', 0x2a2a2e, 1);
      for (const z of [-r, r]) P.b(R, 0, top - 0.66, z, 2 * r + 0.06, 0.05, 0.06, 'neon', 0xff3aa8, [0.3, 0.05, 0.06]);
      for (const x of [-r, r]) P.b(R, x, top - 0.66, 0, 0.06, 0.05, 2 * r - 0.04, 'neon', 0x3ad8ff, [0.06, 0.05, 0.3]);
    },
    // ---- ここから エリア4(照明売り場)・エリア5(キッチンのショールーム)の物 ----
    // つりさげ照明(kind 0 = かさ・1 = ガラスの玉・2 = 布の筒・3 = はだかの電球3つ)。top = 天井の下
    dk_pendant(K, P, o) {
      const L = K.body('dk_pendant', { stick: true, lamp: true, landSnd: 'glass_small' }), top = o.top, len = o.len || 1.0, y = top - len, c = o.c || 0x2a2c30, k = o.kind || 0;
      P.b(L, 0, top - 0.04, 0, 0.12, 0.06, 0.12, 'metal', 0x1a1a1a, 1);
      P.b(L, 0, y, 0, 0.014, len - 0.02, 0.014, 'metal', 0x111111, [0.014, 0.5, 0.014]);
      if (k === 0) { for (let i = 0; i < 6; i++) { const w = 0.08 + i * 0.07; P.b(L, 0, y - (i + 1) * 0.045, 0, w, 0.047, w, 'metal', c, 1); } P.b(L, 0, y - 0.3, 0, 0.36, 0.03, 0.36, 'lamp', 0xfff0d0, [0.18, 0.03, 0.18]); }
      else if (k === 1) { for (let i = 0; i < 5; i++) { const t = -1 + (i + 0.5) * 2 / 5; dkDisk(P, L, 0, y - 0.36 + i * 0.07, 0, 0.17 * Math.sqrt(1 - t * t) * 1.08, 0.072, i === 2 ? 'lamp' : 'glass', i === 2 ? 0xfff4d8 : o.c || 0xe8f0f4); } }
      else if (k === 2) { dkDisk(P, L, 0, y - 0.3, 0, 0.26, 0.3, 'fabric', c); dkDisk(P, L, 0, y - 0.31, 0, 0.22, 0.02, 'lamp', 0xfff0d0); }
      else { P.b(L, 0, y - 0.03, 0, 0.5, 0.05, 0.05, 'metal', 0x1a1a1a, [0.25, 0.05, 0.05]); for (const x of [-0.2, 0, 0.2]) { P.b(L, x, y - 0.25 - Math.abs(x) * 0.4, 0, 0.014, 0.25 + Math.abs(x) * 0.4, 0.014, 'metal', 0x111111, 1); P.b(L, x, y - 0.38 - Math.abs(x) * 0.4, 0, 0.09, 0.13, 0.09, 'lamp', 0xffd890, 1); } }
    },
    // 輪の シャンデリア(光る輪が 3段・下がる ガラスの棒)。top = 天井の下
    dk_ringLight(K, P, o) {
      const top = o.top, R = o.r || 0.95, L = K.body('dk_ringlight', { stick: true, lamp: true, landSnd: 'chandelier', snd: 'glass_fine' });
      const ys = [top - 1.1, top - 1.36, top - 1.6], rs = [R, R * 0.68, R * 0.38];
      P.b(L, 0, ys[2] - 0.02, 0, 0.07, top - ys[2] + 0.04, 0.07, 'chrome', 0xc8ccd0, [0.07, 0.4, 0.07]);   // まん中の 柱(天井から)
      for (let n = 0; n < 3; n++) {
        const r = rs[n], y = ys[n];
        P.b(L, 0, y, 0, 2 * r + 0.06, 0.04, 0.04, 'chrome', 0xc8ccd0, [0.4, 0.04, 0.04]); P.b(L, 0, y, 0, 0.04, 0.04, 2 * r + 0.06, 'chrome', 0xc8ccd0, [0.04, 0.04, 0.4]);   // 輪を 柱に つなぐ 十字
        for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; P.b(L, Math.cos(a) * r, y, Math.sin(a) * r, 0.42 * r, 0.06, 0.42 * r, 'lamp', n === 1 ? 0xffe8c8 : 0xfff4e0, 1); }
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) P.b(L, x * R * 0.7, ys[0] + 0.03, z * R * 0.7, 0.014, top - ys[0] - 0.02, 0.014, 'metal', 0x9a9ca2, [0.014, 0.35, 0.014]);   // つり線(飾り)
      const G = K.body('dk_rods', { stick: true, shatter: true, once: 'glass_fine' });
      for (let n = 0; n < 2; n++) for (let k = 0; k < 20; k += 2) { const a = (k + n) / 20 * Math.PI * 2, r = rs[n], yy = ys[n], hh = 0.3 + (k % 3) * 0.08; P.b(G, Math.cos(a) * r, yy - hh + 0.03, Math.sin(a) * r, 0.03, hh, 0.03, 'glass', 0xe0f0ff, 1); }
    },
    // 床に立つ照明(重い台・細い柱・布の かさ)
    dk_floorLamp(K, P, o) {
      const L = K.body('dk_floorlamp', { lamp: true, landSnd: 'glass_small' }), h = o.h || 1.6, c = o.c || 0xe8dcc0;
      P.b(L, 0, 0, 0, 0.36, 0.05, 0.36, 'metal', 0x2a2c30, [0.18, 0.05, 0.18]);
      P.b(L, 0, 0.05, 0, 0.03, h - 0.05, 0.03, 'chrome', 0xc8ccd0, [0.03, h / 4, 0.03]);
      P.b(L, 0, h - 0.05, 0, 0.12, 0.08, 0.12, 'lamp', 0xfff0c8, 1);
      for (let i = 0; i < 3; i++) { const w = 0.44 - i * 0.06; P.b(L, 0, h - 0.12 + i * 0.12, 0, w, 0.12, w, 'fabric', c, [w / 2, 0.12, w / 2]); }
    },
    // 展示の台(白い台の上に 小さい スタンドの照明 3つ)
    dk_lampTable(K, P, o) {
      const T = K.body('dk_lamptable'), w = o.w || 1.6;
      P.b(T, 0, 0, 0, w, 0.72, 0.6, 'plastic', 0xf2f2ee, [w / 4, 0.24, 0.3]);
      P.b(T, 0, 0.72, 0, w + 0.04, 0.03, 0.64, 'wood', 0xb89a74, [w / 4, 0.03, 0.32]);
      const C = [0xe8402a, 0x2a6ad8, 0xf0d040, 0x3aa84a];
      for (let i = 0; i < 3; i++) {
        const L = K.body('dk_desklamp', { lamp: true, snd: 'glass_small' }), x = -w / 2 + (i + 0.5) * w / 3;
        P.b(L, x, 0.75, 0, 0.18, 0.04, 0.18, 'metal', 0x2a2c30, 1); P.b(L, x, 0.79, 0, 0.03, 0.3, 0.03, 'chrome', 0xc8ccd0, [0.03, 0.15, 0.03]);
        P.b(L, x, 1.09, 0, 0.26, 0.16, 0.26, 'fabric', C[(i + (o.k || 0)) % 4], [0.13, 0.16, 0.13]); P.b(L, x, 1.07, 0, 0.14, 0.03, 0.14, 'lamp', 0xfff0c8, 1);
      }
    },
    // 電球の壁(穴あき板に 電球が ずらり。1つずつ 割れる)
    dk_bulbWall(K, P, o) {
      const w = o.w || 3.2, h = o.h || 2.0, cols = Math.round(w / 0.4), rows = Math.round(h / 0.4), B = K.body('dk_pegboard', { stick: true, snd: 'wood' });
      P.b(B, 0, 0.5, 0, w + 0.2, h + 0.2, 0.05, 'wood', 0xd8c8a8, [0.36, 0.33, 0.05]);
      P.b(B, 0, 0.5 + h + 0.2, 0.04, w + 0.2, 0.08, 0.1, 'led', 0xffd890, [0.4, 0.08, 0.1]);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const L = K.body('dk_bulb', { stick: true, shatter: true, lamp: (r + c) % 3 === 0, snd: 'glass_small' }), x = -w / 2 + (c + 0.5) * w / cols, y = 0.6 + r * h / rows + 0.08;
        P.b(L, x, y + 0.14, 0.035, 0.06, 0.05, 0.06, 'metal', 0xc8a050, 1);   // 口金(板に つく)
        P.b(L, x, y, 0.035, 0.14, 0.15, 0.14, (r + c) % 3 === 0 ? 'lamp' : 'glass', (r + c) % 3 === 0 ? [0xfff0c8, 0xffd890, 0xd8f0ff][c % 3] : 0xeef6fa, 1);
      }
    },
    // システムキッチン(下の戸棚・大理石の天板・流し・コンロ・オーブン・上の戸棚・レンジフード)。長さ w
    dk_kitchen(K, P, o) {
      const w = o.w || 3.2, C = K.body('dk_kitchen', { snd: 'wood' });
      P.b(C, 0, 0, 0.02, w, 0.1, 0.56, 'plastic', 0x2a2c30, [0.4, 0.1, 0.28]);
      P.b(C, 0, 0.1, 0, w, 0.76, 0.6, 'wood', 0xe8e4dc, [0.32, 0.25, 0.3]);
      for (let i = 0; i < Math.round(w / 0.6); i++) { const x = -w / 2 + 0.3 + i * 0.6; P.b(C, x, 0.15, 0.3, 0.57, 0.66, 0.02, 'wood', i % 2 ? 0xdcd6cc : 0xe2ddd4, [0.285, 0.33, 0.02]); P.b(C, x, 0.74, 0.315, 0.3, 0.02, 0.02, 'chrome', 0xc8ccd0, 1); }
      const T = K.body('dk_counter', { snd: 'marble_crack' }); P.b(T, 0, 0.86, 0.02, w + 0.04, 0.05, 0.64, 'marble', 0xf0eeea, [0.32, 0.05, 0.32]);
      const S = K.body('dk_sink', { snd: 'metal' }); P.b(S, -w * 0.25, 0.91, 0, 0.7, 0.012, 0.44, 'chrome', 0xc0c4c8, [0.35, 0.012, 0.22]); P.b(S, -w * 0.25, 0.91, -0.25, 0.04, 0.3, 0.04, 'chrome', 0xd0d4d8, 1); P.b(S, -w * 0.25, 1.19, -0.15, 0.04, 0.04, 0.22, 'chrome', 0xd0d4d8, 1);
      const H = K.body('dk_hob', { snd: 'glass_small' }); P.b(H, w * 0.25, 0.91, 0, 0.62, 0.012, 0.5, 'glass', 0x1a1a1e, [0.31, 0.012, 0.25]);
      for (const [x, z] of [[-0.15, -0.12], [0.15, -0.12], [0, 0.12]]) dkDisk(P, H, w * 0.25 + x, 0.92, z, 0.09, 0.006, 'led', 0xff5a2a);
      const O = K.body('dk_oven', { snd: 'metal', stick: true }); P.b(O, w * 0.25, 0.2, 0.3, 0.56, 0.42, 0.05, 'metal', 0x2a2c30, [0.28, 0.21, 0.05]); P.b(O, w * 0.25, 0.26, 0.325, 0.4, 0.24, 0.03, 'glass', 0x3a2a20, [0.2, 0.12, 0.03]); P.b(O, w * 0.25, 0.54, 0.335, 0.4, 0.03, 0.05, 'chrome', 0xd0d4d8, 1);
      const U = K.body('dk_upper', { stick: true, snd: 'wood' });
      for (const x of [-w * 0.3, w * 0.38]) P.b(U, x, 1.55, -0.12, w * 0.32, 0.72, 0.36, 'wood', 0xe8e4dc, [0.27, 0.24, 0.36]);
      const RH = K.body('dk_hood', { stick: true, snd: 'metal' }); P.b(RH, w * 0.25, 1.62, -0.05, 0.8, 0.14, 0.5, 'chrome', 0xc8ccd0, [0.27, 0.14, 0.25]); P.b(RH, w * 0.25, 1.76, -0.2, 0.3, 0.9, 0.2, 'chrome', 0xc0c4c8, [0.3, 0.3, 0.2]); P.b(RH, w * 0.25, 1.6, 0.0, 0.6, 0.02, 0.3, 'lamp', 0xfff0d0, 1);
      for (let i = 0; i < 3; i++) { const Pn = K.body('dk_pot', { snd: 'metal' }); dkDisk(P, Pn, w * 0.25 + [-0.15, 0.15, 0][i], 0.922, [-0.12, -0.12, 0.12][i], 0.08 + i * 0.01, 0.1 + (i % 2) * 0.05, 'chrome', [0xc8ccd0, 0xd04a2a, 0x2a2c30][i]); }
    },
    // 食器棚(ガラス戸・お皿の山・カップ・どんぶり)。いちばん割れる
    dk_dishCab(K, P, o) {
      const w = o.w || 1.3, C = K.body('dk_dishcab', { snd: 'wood' });
      P.b(C, 0, 0, 0, w, 0.85, 0.48, 'wood', 0x6a4a30, [w / 4, 0.28, 0.24]);
      P.b(C, 0, 0.85, -0.2, w, 1.25, 0.04, 'wood', 0x5a3e28, [w / 4, 0.31, 0.04]);
      for (const s of [-1, 1]) P.b(C, s * (w / 2 - 0.02), 0.85, -0.04, 0.04, 1.25, 0.36, 'wood', 0x6a4a30, [0.04, 0.31, 0.36]);
      P.b(C, 0, 2.1, -0.04, w, 0.06, 0.38, 'wood', 0x6a4a30, [w / 4, 0.06, 0.38]);
      for (let r = 0; r < 3; r++) P.b(C, 0, 0.85 + r * 0.42, -0.04, w - 0.08, 0.025, 0.34, 'wood', 0x7a5a3a, [w / 4, 0.025, 0.34]);
      for (let i = 0; i < 2; i++) P.b(C, -w / 4 + i * w / 2, 0.1, 0.245, w / 2 - 0.03, 0.7, 0.02, 'wood', 0x7a5638, [w / 4, 0.35, 0.02]);
      for (let r = 0; r < 3; r++) {
        const y = 0.875 + r * 0.42;
        for (let i = 0; i < 4; i++) {
          const D = K.body('dk_dish', { snd: 'ceramic_break' }), x = -w / 2 + 0.17 + i * (w - 0.34) / 3;
          if (r === 1) { for (let k = 0; k < 2; k++) P.b(D, x - 0.06 + k * 0.12, y, -0.02, 0.09, 0.1, 0.09, 'ceramic', [0xf4f0e8, 0x3a6a9a, 0xd8a040][(i + k) % 3], 1); continue; }   // カップ
          for (let k = 0; k < 4; k++) P.b(D, x, y + k * 0.03, -0.02, 0.26, 0.03, 0.26, 'ceramic', (k + i) % 2 ? 0xf4f0e8 : r ? 0xe8e0d0 : 0xdce8f0, [0.13, 0.03, 0.13]);   // お皿の山
        }
      }
      const G = K.body('dk_dishglass', { shatter: true, stick: true, once: 'glass_fine' });
      for (let i = 0; i < 2; i++) P.b(G, -w / 4 + i * w / 2, 0.87, 0.15, w / 2 - 0.03, 1.2, 0.012, 'glass', 0xe0f0f4, [0.11, 0.12, 0.012]);
    },
    // 大きい冷蔵庫(両開き・ガラス戸の向こうに びん)
    dk_bigFridge(K, P) {
      const F = K.body('dk_bigfridge', { snd: 'metal' });
      P.b(F, 0, 0, -0.32, 0.95, 1.95, 0.06, 'metal', 0xc8ccd0, [0.24, 0.33, 0.06]);   // 背中
      for (const s of [-1, 1]) P.b(F, s * 0.45, 0, -0.04, 0.05, 1.95, 0.62, 'metal', 0xc8ccd0, [0.05, 0.33, 0.31]);   // 左右
      P.b(F, 0, 0, -0.04, 0.85, 0.18, 0.62, 'metal', 0xb8bcc0, [0.28, 0.18, 0.31]); P.b(F, 0, 1.8, -0.04, 0.85, 0.15, 0.62, 'metal', 0xc8ccd0, [0.28, 0.15, 0.31]);   // 下と上
      for (let r = 0; r < 4; r++) P.b(F, 0, 0.18 + r * 0.42, -0.04, 0.85, 0.02, 0.6, 'glass', 0xe8f4fa, [0.28, 0.02, 0.3]);   // たな
      P.b(F, 0, 1.76, 0.0, 0.8, 0.04, 0.1, 'lamp', 0xe8f4ff, [0.27, 0.04, 0.1]);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) { const B = K.body('dk_fbottle', { snd: 'bottle_break' }); P.b(B, -0.32 + i * 0.16, 0.2 + r * 0.42, 0.05, 0.09, 0.26, 0.09, 'bottle', [0x3a8a4a, 0xd8e8f0, 0xb8741e, 0x2a6ad8, 0xe8402a][(r + i) % 5], 1); }
      const G = K.body('dk_fglass', { shatter: true, stick: true, once: 'glass_fine' }); for (const s of [-1, 1]) P.b(G, s * 0.235, 0.18, 0.275, 0.45, 1.62, 0.012, 'glass', 0xd8ecf4, [0.11, 0.12, 0.012]);
      for (const s of [-1, 1]) P.b(G, s * 0.04, 0.7, 0.29, 0.03, 0.6, 0.03, 'chrome', 0xd0d4d8, 1);
    },
    // アイランド(大理石の天板・木の箱・上に 果物でなく 花びんと 本)
    dk_island2(K, P) {
      const I = K.body('dk_island2', { snd: 'wood' });
      P.b(I, 0, 0, 0, 2.2, 0.88, 0.9, 'wood', 0x3a2a20, [0.37, 0.29, 0.3]);
      const T = K.body('dk_islandtop', { snd: 'marble_crack' }); P.b(T, 0, 0.88, 0, 2.3, 0.05, 1.0, 'marble', 0xf0eeea, [0.38, 0.05, 0.33]);
      for (let i = 0; i < 3; i++) { const V = K.body('dk_vase', { snd: 'ceramic_break' }); P.b(V, -0.7 + i * 0.7, 0.93, 0, 0.16, 0.26 + (i % 2) * 0.12, 0.16, 'ceramic', [0x2a5a8a, 0xe8e0d0, 0x8a3a2a][i], [0.08, 0.13, 0.08]); }
      for (let i = 0; i < 4; i++) { const Sg = K.body('dk_glass', { shatter: true }); P.b(Sg, -0.35 + i * 0.12 + (i > 1 ? 0.5 : 0), 0.93, 0.3, 0.07, 0.12, 0.07, 'glass', 0xeaf6fa, 1); }
    },
    // ダイニングの いす(木)
    dk_dchair(K, P, o) {
      const C = K.body('dk_dchair', { snd: 'wood' }), c = o.c || 0x8a6a4a;
      for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) P.b(C, x, 0, z, 0.04, 0.45, 0.04, 'wood', c, [0.04, 0.225, 0.04]);
      P.b(C, 0, 0.45, 0, 0.44, 0.04, 0.44, 'wood', c, [0.22, 0.04, 0.22]);
      P.b(C, 0, 0.49, -0.2, 0.44, 0.45, 0.04, 'wood', c, [0.22, 0.225, 0.04]);
    },
    // ---- 採点8回目: 照明売り場・キッチンの 小物 ----
    // 壁の 光る 見本の板(木の わく・光る 面・上に かべの 照明)
    dk_wallDisplay(K, P, o) {
      const F = K.body('dk_walldisp', { stick: true, snd: 'glass_small' }), c = o.c || 0xfff0d0;
      P.b(F, 0, 0.7, 0, 1.0, 1.0, 0.06, 'wood', 0xb89a74, [0.25, 0.25, 0.06]);
      P.b(F, 0, 0.78, 0.035, 0.84, 0.84, 0.012, 'lamp', c, [0.21, 0.21, 0.012]);
      for (let i = 0; i < 3; i++) P.b(F, -0.28 + i * 0.28, 1.0 + (i % 2) * 0.22, 0.045, 0.16, 0.16, 0.012, 'plastic', [0x2a6ad8, 0xe8402a, 0xf0c040][i], 1);   // 色の 見本
      const S = K.body('dk_sconce', { stick: true, lamp: true, snd: 'glass_small' });
      P.b(S, 0, 2.0, 0, 0.12, 0.2, 0.06, 'chrome', 0xc8ccd0, 1); P.b(S, 0, 2.08, 0.07, 0.04, 0.1, 0.18, 'chrome', 0xc8ccd0, 1);
      P.b(S, 0, 2.15, 0.14, 0.1, 0.07, 0.1, 'lamp', 0xfff0c8, 1);
      for (let i = 0; i < 3; i++) { const w = 0.14 + i * 0.05; P.b(S, 0, 2.2 + i * 0.05, 0.14, w, 0.062, w, 'glass', 0xf4ead8, 1); }
    },
    // 電球の かご(鉄の あみの 低い かご・中に 電球が 山盛り)
    dk_bulbBin(K, P) {
      const B = K.body('dk_bulbbin', { snd: 'metal' });
      P.b(B, 0, 0, 0, 0.9, 0.04, 0.6, 'metal', 0x3a3c40, [0.3, 0.04, 0.3]);
      for (const s of [-1, 1]) { P.b(B, 0, 0.04, s * 0.29, 0.9, 0.38, 0.02, 'metal', 0x4a4c50, [0.3, 0.19, 0.02]); P.b(B, s * 0.44, 0.04, 0, 0.02, 0.38, 0.6, 'metal', 0x4a4c50, [0.02, 0.19, 0.3]); }
      P.b(B, 0, 0.03, 0, 0.86, 0.23, 0.56, 'paper', 0xc8b088, [0.29, 0.23, 0.28]);   // 中の つめ紙
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const L = K.body('dk_bulb', { shatter: true, snd: 'glass_small' }), h = 0.12 + ((i + j) % 3) * 0.03; P.b(L, -0.35 + i * 0.14, 0.25, -0.21 + j * 0.14, 0.05, 0.05, 0.05, 'metal', 0xc8a050, 1); P.b(L, -0.35 + i * 0.14, 0.29, -0.21 + j * 0.14, 0.11, h, 0.11, (i + j) % 4 ? 'glass' : 'lamp', (i + j) % 4 ? 0xeef6fa : 0xffe0a0, 1); }
      P.b(B, 0, 0.2, 0.31, 0.3, 0.12, 0.006, 'paper', 0xf0d040, 1);   // 値札(字なし)
    },
    // カウンターの いす(銀の 足・丸い 座面)
    dk_stool(K, P, o) {
      const C = K.body('dk_stool', { snd: 'metal' }), c = o.c || 0x2a2c30;
      dkDisk(P, C, 0, 0, 0, 0.2, 0.04, 'chrome', 0xc0c4c8);
      P.b(C, 0, 0.04, 0, 0.05, 0.62, 0.05, 'chrome', 0xc8ccd0, [0.05, 0.31, 0.05]);
      P.b(C, 0, 0.28, 0, 0.34, 0.025, 0.025, 'chrome', 0xc8ccd0, 1); P.b(C, 0, 0.28, 0, 0.025, 0.025, 0.34, 'chrome', 0xc8ccd0, 1);   // 足かけ
      dkDisk(P, C, 0, 0.66, 0, 0.2, 0.07, 'fabric', c);
    },
    // コーヒーの 機械と やかん(カウンターの上に 置く)
    dk_coffee(K, P) {
      const M = K.body('dk_coffee', { snd: 'plastic' });
      P.b(M, 0, 0, 0, 0.3, 0.38, 0.32, 'plastic', 0x1e2024, [0.15, 0.19, 0.16]);
      P.b(M, 0, 0.05, 0.12, 0.2, 0.12, 0.12, 'glass', 0x3a2214, 1);
      P.b(M, 0.08, 0.3, 0.165, 0.06, 0.03, 0.006, 'led', 0x5aff8a, 1);
      const Kt = K.body('dk_kettle', { snd: 'metal' }); dkDisk(P, Kt, -1.45, 0, 0, 0.1, 0.18, 'chrome', 0xd0d4d8); P.b(Kt, -1.45, 0.17, 0, 0.04, 0.05, 0.04, 'plastic', 0x1a1a1a, 1);
      const Cp = K.body('dk_cups', { snd: 'ceramic_break' }); for (let i = 0; i < 3; i++) P.b(Cp, -1.05 + i * 0.09, 0, -0.08, 0.07, 0.08, 0.07, 'ceramic', [0xf4f0e8, 0xd8402a, 0x3a6a9a][i], 1);
    },
    // はちの 観葉植物(小さい)
    dk_plant(K, P) {
      const Pt = K.body('dk_pot', { snd: 'ceramic_break' }); P.b(Pt, 0, 0, 0, 0.22, 0.2, 0.22, 'ceramic', 0xe8e0d0, 1);
      const L = K.body('dk_leaf'); P.b(L, 0, 0.19, 0, 0.04, 0.3, 0.04, 'wood', 0x4a3a22, 1); for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + k * 0.7, r = 0.06 + k * 0.01; P.b(L, Math.cos(a) * r, 0.19 + k * 0.06, Math.sin(a) * r, 0.14, 0.07, 0.14, 'plastic', k % 2 ? 0x2e6a32 : 0x3c7f3a, 1); }
    },
    // 壁の 丸い 時計
    dk_clock(K, P, o) {
      const C = K.body('dk_clock', { stick: true, snd: 'glass_small' }), y = o.cy || 2.6;
      for (const [yc, bh, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) P.b(C, 0, y + yc * 0.22 - bh * 0.11, 0, 0.44 * hw, bh * 0.22 + 0.002, 0.06, 'wood', 0x6a4a30, 1);
      for (const [yc, bh, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) P.b(C, 0, y + yc * 0.18 - bh * 0.09, 0.035, 0.36 * hw, bh * 0.18 + 0.002, 0.012, 'paint', 0xf4f0e8, 1);
      P.b(C, 0, y, 0.045, 0.016, 0.13, 0.008, 'metal', 0x1a1a1a, 1); P.b(C, 0, y - 0.01, 0.045, 0.1, 0.016, 0.008, 'metal', 0x1a1a1a, 1);
    },
    // ゲーム売り場の ワゴン(銀の かご・中に 色とりどりの ソフトの箱・前に 値札)
    dk_gameBin(K, P, o) {
      const B = K.body('dk_gamebin', { snd: 'metal' }), w = o.w || 0.9;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(B, sx * (w / 2 - 0.04), 0, sz * 0.24, 0.04, 0.5, 0.04, 'chrome', 0xc0c4c8, [0.04, 0.25, 0.04]);
      P.b(B, 0, 0.48, 0, w, 0.03, 0.56, 'metal', 0x3a3c42, [0.3, 0.03, 0.28]);
      for (const s of [-1, 1]) { P.b(B, 0, 0.51, s * 0.27, w, 0.22, 0.02, 'chrome', 0xb8bcc0, [0.3, 0.22, 0.02]); P.b(B, s * (w / 2 - 0.01), 0.51, 0, 0.02, 0.22, 0.56, 'chrome', 0xb8bcc0, [0.02, 0.22, 0.28]); }
      const C = [0xe8302a, 0x2a8aff, 0xf0c020, 0x3ac84a, 0xb04ad8, 0xff7a2a, 0x2ad8c8];
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const G = K.body('dk_gamesoft', { snd: 'plastic' }); P.b(G, -w / 2 + 0.13 + i * (w - 0.26) / 4, 0.51, -0.17 + j * 0.17, 0.12, 0.17 + ((i + j) % 2) * 0.03, 0.03, 'plastic', C[(i * 3 + j) % 7], 1); }
      P.b(B, 0, 0.6, 0.285, 0.3, 0.12, 0.006, 'paper', o.tag || 0xffe040, 1);   // 値札(字なし)
      P.b(B, 0, 0.64, 0.29, 0.2, 0.03, 0.004, 'paper', 0xe8302a, 1);
    },
    // ゲーム売り場の 天井からつるした 看板(ドットの絵・ふちが光る)
    dk_gameSign(K, P, o) {
      const S = K.body('dk_gamesign', { stick: true, snd: 'plastic' }), top = o.top || 3.4, y = top - 0.9, w = o.w || 1.5;
      for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) P.b(S, x, y + 0.43, 0, 0.012, top - y - 0.43, 0.012, 'metal', 0x2a2a2e, 1);
      P.b(S, 0, y, 0, w, 0.46, 0.05, 'plastic', 0x16141e, [0.3, 0.23, 0.05]);
      P.b(S, 0, y + 0.43, 0.02, w, 0.03, 0.03, 'neon', 0xff3aa8, [0.3, 0.03, 0.03]); P.b(S, 0, y, 0.02, w, 0.03, 0.03, 'neon', 0x3ad8ff, [0.3, 0.03, 0.03]);
      const C = [0xf0c020, 0xe8302a, 0x3ac84a, 0x2a8aff];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) if ((i * 5 + j * 3) % 4) P.b(S, -0.56 + i * 0.14, y + 0.1 + j * 0.1, 0.03, 0.1, 0.07, 0.006, 'screen', C[(i + j * 2) % 4], 1);
    },
    // 台所の 床の マット(数えない)
    dk_mat(K, P, o) {
      const R = K.body('dk_mat', { cnt: false }), w = o.w || 2.4, d = o.d || 1.6;
      P.b(R, 0, 0, 0, w, 0.015, d, 'carpet', o.c || 0x3a5a6a, [0.4, 0.015, 0.4]);
      P.b(R, 0, 0.015, 0, w - 0.16, 0.004, d - 0.16, 'carpet', 0xe8e0d0, [0.4, 0.004, 0.4]);
      P.b(R, 0, 0.019, 0, w - 0.26, 0.004, d - 0.26, 'carpet', o.c || 0x3a5a6a, [0.4, 0.004, 0.4]);
    },
  },
  areas: [
    // ---- エリア1: 売り場(つきあたりの壁は 次のエリアへの 間の壁) ----
    { time: 32,
      goal: { text: '売り場を こわせ', target: 'テレビの壁' },
      room: { x0: -3.8, x1: 3.8, zf: 0.5, zb: -9.5, h: 4.0, wall: 0xdedcd6, baseColor: 0x9a9da2, skip: ['B'],
        floor: { mat: 'marble', colors: [0xd6d6d2, 0xc8c8c4], tile: 0.6 },
        pillarX: [-1.45, 1.45], pillarZ: [-2.0, -6.6], pillarColor: 0xdcdad2, pillarSize: 0.5,
        beamColor: 0xdcdad4, ceilColor: 0xe6e6e2, lampX: [-0.62, 0.62], lampZ: [-1.3, -4.3, -7.3], lampColor: 0xffffff },
      items: [
        // つきあたり: テレビの壁(下の列は台の上・上の2列は壁かけ)
        ['dk_tvwall', 0, -9.5, 0, { free: true }],
        ['dk_tv', -2.62, -9.27, 0, { y: 0.52, w: 1.45, h: 0.86, stand: true, pic: 0, free: true }],
        ['dk_tv', 0, -9.27, 0, { y: 0.52, w: 2.5, h: 1.42, stand: true, pic: 1, target: 0.4, mark: [-0.75, 0, 0] }],
        ['dk_tv', 2.62, -9.27, 0, { y: 0.52, w: 1.45, h: 0.86, stand: true, pic: 2, free: true }],
        ['dk_speaker', -1.55, -9.25, 0, { y: 0.52, h: 1.0, free: true }], ['dk_speaker', 1.55, -9.25, 0, { y: 0.52, h: 1.0, free: true }],
        ['dk_tv', -2.7, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 4 }], ['dk_tv', -0.9, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 5 }],
        ['dk_tv', 0.9, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 3 }], ['dk_tv', 2.7, -9.4, 0, { y: 2.05, w: 1.6, h: 0.9, pic: 6 }],
        // 左: 冷蔵庫の列(通路を向く) / 右: 洗濯機と乾燥機の列
        ['dk_fridge', -2.15, -4.05, 1, { c: 0xd0d2d4 }], ['dk_fridge', -2.15, -4.83, 1, { c: 0xf4f4f2, mat: 'plastic', pop: 0xe8402a }],
        ['dk_fridge', -2.15, -5.61, 1, { c: 0x1e1f22, mat: 'paint' }], ['dk_fridge', -2.15, -7.25, 1, { c: 0x8a9aa6, mat: 'paint', pop: 0x3aa84a, free: true }],
        ['dk_fridge', -2.15, -8.03, 1, { c: 0xe8dcc8, mat: 'paint', h: 1.7, free: true }],
        ['dk_washer', 2.17, -3.95, 3, { top: 0xe8e8e6 }], ['dk_washer', 2.17, -4.6, 3, { c: 0xdcdee2, pop: 0xffd23a }],
        ['dk_washer', 2.17, -5.25, 3, { c: 0x3a3c40, top: 0x3a3c40 }], ['dk_washer', 2.17, -7.0, 3, { top: 0xf4f4f2 }],
        ['dk_washer', 2.17, -7.65, 3, { c: 0xc8d4e0, free: true }], ['dk_washer', 2.17, -8.3, 3, { c: 0xf4f4f2, top: 0xf4f4f2, free: true }],
        // 柱の間: 段ボールの山
        ['dk_boxes', -2.2, -6.4, 1, { n: 3, free: true }], ['dk_boxes', 2.22, -6.15, 3, { n: 2, free: true }],
        // まん中の島: 電子レンジ
        ['dk_microIsland', 0, -5.6, 0, { cols: 4, target: 0.4, mark: [0.8, 0, 0] }],
        // 手前: 展示台とレジ
        ['dk_table', -1.3, -3.0, 0, { w: 1.3, d: 0.75 }],   // 左右の はしへ(まん中を あける)
        ['dk_register', 1.65, -3.05, 0, { w: 1.3 }],
        ['dk_speaker', -2.55, -2.55, 0, { h: 1.15 }],
        ['dk_gondola', 0.15, -2.35, 0, { w: 1.3 }],   // 手前の 低い たな(下半分が 白い床だけに ならない)
        // たれ幕
        ['dk_banner', -2.2, -4.3, 0, { top: 3.9, c: 0xe8402a, free: true }], ['dk_banner', 2.2, -4.3, 0, { top: 3.9, c: 0x2a6ad8, free: true }],
      ] },
    // ---- エリア2: 奥の在庫置き場(テレビの壁が はじけて まっすぐ前へ) ----
    { time: 21, camera: { pos: [0, 1.7, -6.8], look: [0, 1.05, -16.5] }, moveTime: 1.8,
      spot: { pos: [0, 3.6, -9.0], target: [0, 0.8, -14.0], power: 55 },
      hint: '在庫置き場だ! 箱の山と 修理台を こわせ',
      goal: { text: '在庫置き場を こわせ', target: '箱の山と修理台' },
      wall: { x: 0, z: -9.65, w: 7.6, h: 4.25, color: 0x24262a },
      room: { x0: -3.8, x1: 3.8, zf: -9.5, zb: -16.5, h: 4.0, wall: 0xb4b0a6, wallMat: 'concrete', baseColor: 0x3a3c40, skip: ['L'],
        floor: { mat: 'concrete', colors: [0x8e8c88, 0x86847f], tile: 1.0 },
        pillarX: [-2.6, 2.6], pillarZ: [-13.0], pillarMat: 'metal', pillarColor: 0x7a8a9a, pillarSize: 0.3,
        beamColor: 0x6a7480, ceilColor: 0x9a9a96, lampX: [-1.3, 1.3], lampZ: [-10.6, -13.6], lampColor: 0xf4fbff },
      items: [
        ['dk_floorLine', -1.9, -13.0, 0, { len: 6.6, free: true }], ['dk_floorLine', 1.9, -13.0, 0, { len: 6.6, free: true }],
        // 奥の壁: 金属の棚3つ と 鉄のとびら
        ['dk_shelving', -2.3, -16.22, 0, { w: 1.5 }], ['dk_shelving', -0.7, -16.22, 0, { w: 1.5 }], ['dk_shelving', 2.4, -16.22, 0, { w: 1.5 }],
        ['dk_door', 1.0, -16.5, 0, { free: true }],
        // まん中: 大きい箱の山(パレット2枚の上に 2・2・1)
        ['dk_pallet', 0.3, -14.6, 0, { free: true }], ['dk_pallet', 1.6, -14.6, 0, { free: true }],
        ['dk_bigbox', 0.3, -14.6, 0, { y: 0.125, c: 0x2a6ad8, target: 0.4 }], ['dk_bigbox', 1.6, -14.6, 0, { y: 0.125, c: 0xe8402a, target: 0.4 }],
        ['dk_bigbox', 0.35, -14.6, 0, { y: 0.845, h: 0.62, c: 0x3aa84a }], ['dk_bigbox', 1.55, -14.6, 0, { y: 0.845, h: 0.62, c: 0x1a1a1e }],
        ['dk_bigbox', 0.95, -14.6, 0, { y: 1.465, w: 1.2, h: 0.55, c: 0x8a4ad8 }],
        // 左: 修理台 / 右の手前: かご車
        ['dk_bench', -1.3, -14.4, 0, { target: 0.4 }],
        ['dk_cage', 2.5, -11.4, 3, { free: true }], ['dk_cage', 2.5, -12.2, 3, { free: true }],
        ['dk_shelving', -3.45, -13.0, 1, { w: 1.6, free: true }], ['dk_shelving', 3.45, -13.6, 3, { w: 1.6, free: true }],
      ] },
    // ---- エリア3: ゲーム機売り場(左を向く・暗い部屋に 光る画面) ----
    { time: 15, camera: { pos: [-2.95, 1.62, -13.0], look: [-11.3, 1.1, -13.0] }, moveTime: 2.0,
      spot: { pos: [-4.6, 3.0, -13.0], target: [-10.0, 0.9, -13.0], power: 60 },
      hint: 'ゲーム売り場! 試遊台と ケースを こわせ',
      goal: { text: 'ゲーム売り場を こわせ', target: '試遊台とショーケース' },
      wall: { x: -3.95, z: -13.0, rot: 1, w: 7.0, h: 4.25, color: 0xb4b0a6 },
      room: { x0: -11.3, x1: -3.8, zf: -9.5, zb: -16.5, h: 3.4, wall: 0x1c1a28, baseColor: 0x0a0a10, skip: ['R', 'B'], front: true,
        floor: { mat: 'carpet', colors: [0x2a2440, 0x221e36], tile: 0.5 },
        pillarX: [-7.6], pillarZ: [-9.95, -16.05], pillarColor: 0x2a2838, pillarSize: 0.4,
        beamColor: 0x22202c, ceilColor: 0x18161f, lamps: 'none' },
      items: [
        ['dk_gwall', -11.3, -13.0, 1, { w: 4.8, sw: 2.6, target: 0.4 }],
        ['dk_kiosk', -10.3, -11.75, 1, { c: 0xff3aa8, pic: 8, target: 0.45 }], ['dk_kiosk', -10.3, -14.25, 1, { c: 0x3ad8ff, pic: 9, cc: 0x1a1a1e, pc: 0xf2f2f0, target: 0.45 }],
        ['dk_gchair', -10.0, -10.85, 1, { c: 0xe8302a }], ['dk_gchair', -10.0, -15.15, 1, { c: 0x2a8aff }],
        ['dk_showcase', -6.9, -13.0, 1, { w: 2.0, bh: 0.5, gh: 0.34, target: 0.4 }],
        ['dk_ring', -9.0, -13.0, 0, { top: 3.4, r: 0.7, free: true }],
        // 数える物を足す(すぐ終わらないように): ソフトの ワゴン2台・ゲーム機の箱
        ['dk_gameBin', -6.0, -12.0, 1], ['dk_gameBin', -6.0, -14.0, 1, { tag: 0x5ad8ff }],
        ['dk_gameSign', -6.4, -13.0, 1, { top: 3.4 }],
        // 採点10回目: 速い人で 4.5秒だったので いす2つと ワゴン1台を足す
        ['dk_gchair', -8.4, -10.7, 1, { c: 0xf0c020 }], ['dk_gchair', -8.4, -15.3, 1, { c: 0x3ac84a }],
        ['dk_gameBin', -8.4, -13.0, 1, { tag: 0xf0c020 }],
      ] },
    // ---- エリア4: 照明売り場(ゲーム売り場の 奥の壁の向こう)----
    { time: 20, camera: { pos: [-6.3, 1.62, -14.6], look: [-7.9, 1.05, -24.0] }, moveTime: 1.9,
      spot: { pos: [-7.4, 3.2, -18.5], target: [-7.8, 0.6, -21.5], power: 60 },
      hint: '照明売り場だ! 光る輪と 電球の壁を こわせ',
      goal: { text: '照明売り場を こわせ', target: '光る輪と電球の壁' },
      wall: { x: -7.55, z: -16.65, w: 7.5, h: 3.65, color: 0x1c1a28 },
      room: { x0: -11.3, x1: -3.8, zf: -16.5, zb: -24.0, h: 3.4, wall: 0xe8e4dc, baseColor: 0x8a8680, skip: ['R'],
        floor: { mat: 'marble', colors: [0xe0deda, 0xd2d0cc], tile: 0.6 },
        pillarX: [-10.0, -5.1], pillarZ: [-17.2, -23.4], pillarColor: 0xe0ded6, pillarSize: 0.45,
        beamColor: 0xdcdad4, ceilColor: 0x2a2a2e, lamps: 'none' },
      items: [
        ['dk_ringLight', -7.6, -21.0, 0, { top: 3.4, r: 0.95, target: 0.25 }],
        ['dk_bulbWall', -7.9, -23.97, 0, { w: 3.6, h: 2.0, target: 0.15 }],
        ['dk_lampTable', -7.1, -18.4, 0, { w: 1.6 }], ['dk_lampTable', -8.3, -22.6, 0, { w: 1.4, k: 2 }],
        ['dk_floorLamp', -8.45, -19.3, 0, { c: 0xe8dcc0 }], ['dk_floorLamp', -5.9, -19.8, 0, { c: 0x2a4a6a, h: 1.7 }], ['dk_floorLamp', -6.3, -22.6, 0, { c: 0xd84a3a, h: 1.5 }],
        ['dk_pendant', -6.1, -20.0, 0, { top: 3.4, len: 1.0, kind: 1 }], ['dk_pendant', -9.1, -20.2, 0, { top: 3.4, len: 1.1, kind: 2, c: 0xe8d8b0 }],
        ['dk_pendant', -6.0, -22.4, 0, { top: 3.4, len: 0.9, kind: 3 }], ['dk_pendant', -9.5, -22.2, 0, { top: 3.4, len: 0.95, kind: 0, c: 0x2a6a5a }],
        ['dk_pendant', -7.05, -18.4, 0, { top: 3.4, len: 0.8, kind: 0, c: 0xd8402a }],
        ['dk_shelving', -10.95, -21.3, 1, { w: 1.6, free: true }], ['dk_shelving', -4.15, -21.3, 3, { w: 1.6, free: true }],
        // 奥の壁の 光る 見本の板と 壁の照明・手前の 低い 箱と 電球の かご
        ['dk_wallDisplay', -10.6, -23.97, 0, { c: 0xfff0d0 }], ['dk_wallDisplay', -5.1, -23.97, 0, { c: 0xd8ecff }],
        ['dk_bulbBin', -7.55, -17.35, 0], ['dk_boxes', -5.75, -17.4, 0, { n: 2 }], ['dk_bigbox', -9.35, -17.45, 0, { w: 1.0, h: 0.6, d: 0.7, c: 0xf0c040 }],
      ] },
    // ---- エリア5: キッチンの ショールーム(右の壁の向こう・さいご)----
    { time: 21, camera: { pos: [-4.5, 1.62, -20.4], look: [3.8, 1.25, -20.4] }, moveTime: 2.0,
      spot: { pos: [-0.5, 3.2, -20.4], target: [2.0, 0.6, -20.4], power: 60 },
      hint: 'キッチンだ! 食器棚と キッチンを こわせ',
      goal: { text: 'キッチンを こわせ', target: 'キッチンと食器棚' },
      wall: { x: -3.65, z: -20.4, rot: 1, w: 7.2, h: 3.65, color: 0xe8e4dc },
      room: { x0: -3.8, x1: 3.8, zf: -16.8, zb: -24.0, h: 3.4, wall: 0xf0ece4, baseColor: 0x6a4a30, skip: ['L'],
        floor: { mat: 'wood', colors: [0xb89a74, 0xa88a64, 0xc4a680], tile: 0.6 },
        windowsB: [[-2.6, -0.6], [0.6, 2.6]],
        pillarX: [-2.8, 2.4], pillarZ: [-17.3, -23.5], pillarColor: 0xe8e4dc, pillarSize: 0.45,
        beamColor: 0xe0dcd4, ceilColor: 0xf0eee8, lampX: [-1.4, 1.4], lampZ: [-18.4, -22.4], lampColor: 0xfff6e0 },
      items: [
        ['dk_kitchen', 3.5, -20.4, 3, { w: 3.2, target: 0.15 }],
        ['dk_dishCab', 3.53, -22.75, 3, { w: 1.2, target: 0.35 }], ['dk_bigFridge', 3.45, -18.05, 3],
        ['dk_island2', 0.9, -20.4, 1],
        // 手前を ふさいでいた 食卓と いすは やめて、アイランドの前に カウンターの いす3つ・床に マット
        ['dk_stool', 0.05, -21.1, 0], ['dk_stool', 0.05, -20.4, 0, { c: 0x8a3a2a }], ['dk_stool', 0.05, -19.7, 0],
        ['dk_mat', -0.6, -20.4, 1, { w: 3.0, d: 2.2 }], ['dk_mat', 2.75, -20.4, 1, { w: 2.6, d: 0.7, c: 0x5a4a3a }],
        ['dk_coffee', 3.55, -18.95, 3, { y: 0.91 }], ['dk_plant', 3.45, -18.05, 0, { y: 1.95 }], ['dk_clock', 3.77, -22.75, 3, { cy: 2.65 }],
        ['dk_bigbox', -2.6, -22.9, 1, { w: 1.0, h: 0.66, d: 0.8, c: 0x3aa84a }], ['dk_boxes', -2.7, -17.9, 1, { n: 2 }],
        ['dk_pendant', 0.9, -19.8, 0, { top: 3.4, len: 1.1, kind: 1, c: 0xf0e0c0 }], ['dk_pendant', 0.9, -21.0, 0, { top: 3.4, len: 1.1, kind: 1, c: 0xf0e0c0 }],
        ['dk_microIsland', -1.0, -23.4, 0, { cols: 3, free: true }],
        // 手前の 床が 空にならないように: 低い段ボール2つと 小さいマット
        ['dk_bigbox', -1.85, -21.0, 3, { w: 0.5, h: 0.42, d: 0.6, c: 0xf0a020 }], ['dk_bigbox', -1.9, -19.8, 3, { w: 0.5, h: 0.36, d: 0.62, c: 0x2a6ad8 }],
        ['dk_mat', -1.95, -20.4, 0, { w: 0.62, d: 0.52, c: 0x8a4a3a }],
      ] },
  ],
};
