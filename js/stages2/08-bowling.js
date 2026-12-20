// 8面「ボウリング場」(v2)。夜の光るボウリング(レーンのふちが光る)。少し高い席から レーンを見下ろす。
//   手前から: ソファの席 → ボール棚 → ボールの返却機 → 上につるした点数の画面 → 4本のレーン → 奥にピン → ネオンの飾りの壁
//   物の名前は bw_ で始める(ほかの面の物と ぶつからないように)
const LANES = [-2.7, -0.9, 0.9, 2.7], FOUL = -2.6, DECK = -9.6, END = -11.1;
const pickc = (a, i) => a[((i % a.length) + a.length) % a.length];
const BALLS = [0xc8202a, 0x2a5ad8, 0x8a2ad0, 0x22a05a, 0xf08a1a, 0x1a1a1e, 0xe03a9a, 0x20b0c8];
const NEON = [0xff3fa0, 0x3fe0ff, 0xffd040, 0x8a5cff];

// ボール(3x3x3 から 角を抜いた丸)。y = 下の高さ
function ball(K, P, x, y, z, color) {
  const B = K.body('ball', { snd: 'heavy_land', landSnd: 'heavy_land' }), c = 0.08;
  for (let i = -1; i <= 1; i++) for (let j = 0; j <= 2; j++) for (let k = -1; k <= 1; k++) {
    if (i !== 0 && (j !== 1) && k !== 0) {   // 角は 小さい箱にして 丸く見せる
      const s = 0.05;
      P.b(B, x + i * (c / 2 + s / 2), y + (j === 0 ? c - s : 2 * c), z + k * (c / 2 + s / 2), s, s, s, 'paint', color, 1);
      continue;
    }
    P.b(B, x + i * c, y + j * c, z + k * c, c, c, c, 'paint', (i + j + k) === 1 && j === 2 ? 0x111114 : color, 1);
  }
}
// ピン(白い陶器・首に赤い帯)。1.4倍の大きさ
function pin(K, P, x, z) {
  const B = K.body('pin', { snd: 'pins' });
  let y = 0.06;
  [[0.1, 0.05], [0.17, 0.17], [0.13, 0.07], [0.07, 0.06, 1], [0.08, 0.04], [0.11, 0.1], [0.07, 0.03]].forEach(([w, h, red]) => {
    P.b(B, x, y, z, w, h, w, 'ceramic', red ? 0xc8202a : 0xf6f4f0, 1); y += h;
  });
}
// 3x5 の点の数字(ネオン)
const DIG = { 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'], 3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'] };

export default {
  id: 'v2-bowling', no: 8,
  title: 'ボウリング場', sub: 'ピンも レーンも',
  color: '#2a3a6a', time: 60, hp: 1.42, backdrop: 'night',
  camera: { pos: [0, 2.15, 1.3], look: [0, 0.5, -9], fov: 68 },
  light: { sky: '#5a5aa8', ground: '#1c1236', skyPower: 0.7, sunPower: 0.0, bg: '#06060e',
    points: [{ pos: [0, 2.0, -10.0], color: '#e8f0ff', power: 14, distance: 7 }, { pos: [0, 2.7, -0.8], color: '#ff6ac0', power: 7, distance: 7 }] },
  spot: { pos: [0, 3.4, -3.5], target: [0, 0, -9.5], power: 70, angle: 0.9 },
  blast: 0.52,
  bgm: { tempo: 118, key: 'G', mood: 'groove' },
  room: { x0: -4.1, x1: 4.1, zf: 1.6, zb: -12.8, h: 3.6, wall: 0x241e44, baseColor: 0x0c0a18,
    floor: { mat: 'carpet', colors: [0x1c1f4a, 0x281a48], tile: 0.8 },
    pillarX: [-3.85, 3.85], pillarZ: [-1.2, -5.6, -10.0], pillarColor: 0x2e2a52, pillarSize: 0.5,
    beamColor: 0x1a1830, ceilColor: 0x15142a, lampX: [-1.8, 1.8], lampZ: [-3.2, -6.2], lampColor: 0xeef2ff },
  props: {
    // レーン1本(木の板・ファウルライン・矢じるし・ピンの台・両側のみぞ)
    bw_lane(K, P, o) {
      const L = K.body('lane'), x0 = -0.53;
      P.b(L, 0, 0, FOUL - 0.03 - 0, 1.06, 0.06, 0.06, 'plastic', 0x111114, [0.265, 0.06, 0.06]);
      for (let k = 0; k < 4; k++) P.b(L, x0 + 0.1325 + k * 0.265, 0, (FOUL - 0.06 + DECK) / 2, 0.265, 0.06, FOUL - 0.06 - DECK, 'wood', k % 2 ? 0xd2a46c : 0xdcb07a, [0.265, 0.06, 0.9]);
      P.b(L, 0, 0, (DECK + END) / 2, 1.54, 0.06, DECK - END, 'wood', 0xe6c290, [0.385, 0.06, 0.5]);   // ピンの台
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
        if (k === 0 && s < 0) continue;
        const x = x0 + 0.1325 + k * 0.265 + s * 0.07, dz = Math.abs(x) * 0.6;
        P.b(L, x, 0.06, -5.2 + dz, 0.05, 0.008, 0.14, 'wood', 0x6a3a1c, 1);
        P.b(L, x, 0.06, -3.4, 0.04, 0.008, 0.04, 'wood', 0x6a3a1c, 1);
      }
      for (const s of [-1, 1]) { const G = K.body('gutter'); P.b(G, s * 0.65, 0, (FOUL + DECK) / 2, 0.24, 0.03, FOUL - DECK, 'metal', 0x2a2c34, [0.24, 0.03, 1.0]); }
      // 助走の床(ファウルラインの手前)
      const A = K.body('approach'), ins = o.inner || 0;   // inner: 返却機の側を あける
      const ax0 = -0.77 + (o.side < 0 ? 0 : ins), ax1 = 0.77 - (o.side > 0 ? 0 : ins);
      P.b(A, (ax0 + ax1) / 2, 0, (-1.35 + FOUL) / 2, ax1 - ax0, 0.06, -1.35 - FOUL, 'wood', 0xc89a64, [0.37, 0.06, 0.6]);
      // ピン10本
      const sx = 0.38, sz = 0.33;
      for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) pin(K, P, (i - r / 2) * sx, DECK - 0.2 - r * sz);
    },
    // レーンの間のふち(白・上に光る線)
    bw_cap(K, P, o) {
      const C = K.body('capping'), w = o.w || 0.26, z0 = o.z0 || FOUL, len = z0 - END;
      P.b(C, 0, 0, z0 - len / 2, w, 0.1, len, 'plastic', 0xe4e4ec, [w, 0.1, 1.0]);
      const N = K.body('capneon', { stick: true }); P.b(N, 0, 0.1, z0 - len / 2, 0.06, 0.025, len, 'neon', o.color || 0xff3fa0, [0.06, 0.025, 1.0]);
    },
    // ボールの返却機(紫の箱+前にボール2つ)
    bw_return(K, P, o) {
      const R = K.body('return', { snd: 'metal' }), c = 0x3a2a8a;
      P.b(R, 0, 0, 0, 0.56, 0.5, 0.8, 'paint', c, [0.28, 0.25, 0.27]);
      P.b(R, 0, 0.5, -0.05, 0.5, 0.16, 0.66, 'paint', c, [0.25, 0.16, 0.33]);
      P.b(R, 0, 0.66, -0.1, 0.4, 0.1, 0.5, 'paint', 0x4a3aa8, [0.2, 0.1, 0.25]);
      P.b(R, 0, 0.76, -0.1, 0.3, 0.02, 0.3, 'led', 0x60e0ff, [0.15, 0.02, 0.15]);
      for (const s of [-1, 1]) P.b(R, s * 0.27, 0.2, 0.0, 0.03, 0.5, 0.8, 'chrome', 0xc8ccd2, [0.03, 0.25, 0.4]);
      for (const s of [-1, 1]) P.b(R, s * 0.12, 0.36, 0.4 + 0.3, 0.06, 0.04, 0.6, 'chrome', 0xc8ccd2, [0.06, 0.04, 0.3]);   // 前に出たレール
      for (const s of [-1, 1]) P.b(R, s * 0.12, 0, 0.95, 0.06, 0.36, 0.06, 'chrome', 0xc8ccd2, [0.06, 0.18, 0.06]);
      ball(K, P, 0, 0.4, 0.55, BALLS[0]); ball(K, P, 0, 0.4, 0.82, BALLS[1]);
    },
    // ボール棚(2段・色とりどりのボール)
    bw_rack(K, P, o) {
      const F = K.body('rack', { snd: 'metal' }), w = o.w || 2.0, n = o.n || 7;
      for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) for (const z of [-0.16, 0.16]) P.b(F, x, 0, z, 0.04, 0.95, 0.04, 'chrome', 0xc8ccd2, [0.04, 0.32, 0.04]);
      for (const y of [0.26, 0.66]) for (const z of [-0.08, 0.08]) P.b(F, 0, y, z, w - 0.08, 0.04, 0.04, 'chrome', 0xc8ccd2, [0.24, 0.04, 0.04]);
      for (const y of [0.26, 0.66]) for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) P.b(F, x, y, 0, 0.04, 0.04, 0.28, 'chrome', 0xc8ccd2, 1);
      P.b(F, 0, 0.95, 0, w, 0.04, 0.4, 'wood', 0x2a1e3a, [0.25, 0.04, 0.4]);
      for (const [y, t] of [[0.3, 0], [0.7, 3]]) for (let i = 0; i < n; i++) ball(K, P, -w / 2 + 0.2 + i * (w - 0.4) / (n - 1), y, 0, pickc(BALLS, i + t));
    },
    // 点数の画面(天井から棒でつるす)
    bw_screen(K, P, o) {
      const S = K.body('scorescreen', { stick: true, landSnd: 'tv_break' }), w = 1.4, h = 0.74, y0 = 2.62;
      P.b(S, 0, y0 + h, -0.02, 0.05, 3.5 - y0 - h, 0.05, 'metal', 0x2a2b30, [0.05, 0.23, 0.05]);
      P.b(S, 0, y0, 0, w + 0.08, h, 0.1, 'plastic', 0x101014, [0.37, 0.37, 0.1]);
      const cw = w / 10, rows = [[0xff9a2a, 0xffb84a], [0xdfe8ff, 0xb8c8f0], [0x1a3a9a, 0x24489e], [0xdfe8ff, 0xb8c8f0], [0x1a3a9a, 0x24489e]];
      rows.forEach((pair, r) => {
        for (let i = 0; i < 10; i++) {
          let col = pair[i % 2];
          if ((r === 1 || r === 3) && (i * 3 + r + (o.k || 0)) % 7 === 0) col = 0xe82a3a;   // ストライクの印
          P.b(S, -w / 2 + (i + 0.5) * cw, y0 + 0.03 + (4 - r) * 0.136, 0.056, cw - 0.012, 0.124, 0.012, 'screen', col, 1);
        }
      });
    },
    // ピンの上の飾りの壁(紺色+ネオンの線・レーンの数字・ピンの形・星)
    bw_fascia(K, P, o) {
      const F = K.body('fascia', { stick: true, landSnd: 'ceiling_fall' }), w = 7.2, y0 = 1.3, h = 3.5 - y0, fz = 0.1;
      P.b(F, 0, y0, 0, w, h, 0.2, 'wood', 0x141a3e, [0.3, 0.315, 0.2]);
      const neon = (name, color, cells, px) => { const N = K.body(name, { stick: true }); for (const [x, y] of cells) P.b(N, x, y, fz + 0.01, px, px, 0.02, 'neon', color, 1); };
      // 下の光る帯(ピンを照らす)
      const L = K.body('pinlight', { stick: true, lamp: true }); P.b(L, 0, y0, fz + 0.015, w, 0.08, 0.03, 'lamp', 0xf4f8ff, [0.41, 0.08, 0.03]);
      // 横の線 2本
      for (const [y, c] of [[1.55, NEON[1]], [3.22, NEON[0]]]) { const N = K.body('neonline', { stick: true }); P.b(N, 0, y, fz + 0.01, w - 0.3, 0.05, 0.02, 'neon', c, [0.41, 0.05, 0.02]); }
      // レーンの数字
      LANES.forEach((lx, n) => {
        const px = 0.09, cells = [];
        DIG[n + 1].forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') cells.push([lx + (c - 1) * px, 2.95 - (r + 1) * px]); }));
        neon('digit', NEON[(n + 2) % 4], cells, px);
      });
      // ピンの形(点の絵)と 星
      const PIN = ['.#.', '###', '###', '.#.', '.#.', '###', '###', '###', '.#.'];
      for (const [cx, k] of [[-1.8, 0], [0, 1], [1.8, 3]]) {
        const px = 0.07, cells = [];
        PIN.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') cells.push([cx + (c - 1) * px, 2.85 - (r + 1) * px]); }));
        neon('neonpin', NEON[k], cells, px);
      }
      for (const [x, y, k] of [[-3.5, 2.55, 2], [-1.2, 2.1, 1], [1.25, 2.15, 0], [3.5, 2.5, 2], [-2.2, 1.8, 3], [2.25, 1.85, 1]]) {
        const px = 0.06; neon('star', NEON[k], [[x, y], [x - px, y], [x + px, y], [x, y - px], [x, y + px]], px);
      }
    },
    // ピンの後ろの黒いクッション(奥の壁に貼る)
    bw_pit(K, P, o) {
      const C = K.body('pitcushion', { stick: true }), w = o.w || 8.2;
      P.b(C, 0, 0, 0, w, 1.1, 0.4, 'rubber', 0x0e0e12, [0.41, 0.37, 0.4]);
    },
    // 小さな丸テーブル(ソファの前)
    bw_table(K, P, o) {
      const T = K.body('table');
      P.b(T, 0, 0, 0, 0.36, 0.03, 0.36, 'metal', 0x2a2b30, [0.18, 0.03, 0.18]);
      P.b(T, 0, 0.03, 0, 0.06, 0.48, 0.06, 'chrome', 0xc8ccd2, [0.06, 0.24, 0.06]);
      P.b(T, 0, 0.51, 0, 0.56, 0.04, 0.56, 'wood', 0x2a1e3a, [0.28, 0.04, 0.28]);
      for (const [x, z, c] of [[-0.12, 0.08, 0xd8333a], [0.1, -0.1, 0x3fb8ff], [0.14, 0.12, 0xf0f0f0]]) { const C = K.body('cup'); P.b(C, x, 0.55, z, 0.08, 0.12, 0.08, 'plastic', c, 1); }
    },
  },
  items: [
    // レーン4本(まん中の2本は 返却機の側をあける)
    ['bw_lane', LANES[0], 0, 0, { side: 0 }], ['bw_lane', LANES[1], 0, 0, { side: 1, inner: 0.17 }],
    ['bw_lane', LANES[2], 0, 0, { side: -1, inner: 0.17 }], ['bw_lane', LANES[3], 0, 0, { side: 0 }],
    ['bw_cap', -1.8, 0, 0, { color: NEON[0] }], ['bw_cap', 0, 0, 0, { color: NEON[1], z0: -2.45 }], ['bw_cap', 1.8, 0, 0, { color: NEON[3] }],
    ['bw_cap', -3.535, 0, 0, { w: 0.13, color: NEON[2] }], ['bw_cap', 3.535, 0, 0, { w: 0.13, color: NEON[2] }],
    ['bw_return', 0, -2.05, 0],
    ['bw_fascia', 0, -9.2, 0],
    ['bw_pit', 0, -12.6, 0],
    // 点数の画面
    ['bw_screen', -0.8, -1.7, 0, { k: 0 }], ['bw_screen', 0.8, -1.7, 0, { k: 3 }],
    ['bw_screen', -2.7, -1.7, 0, { k: 5 }], ['bw_screen', 2.7, -1.7, 0, { k: 2 }],
    // 手前: ソファの席・テーブル・ボール棚
    ['bw_rack', 0, -0.78, 0, { w: 2.0, n: 7 }],
    ['sofa', -0.95, 0.3, 2, { w: 1.7, color: 0x6a2a8a }], ['sofa', 0.95, 0.3, 2, { w: 1.7, color: 0x1f7a8a }],
  ],
};
