// 8面「ボウリング場」(v2)。夜の光るボウリング(レーンのふちが光る)。
//   カメラは レーンの中ほど(助走の先)に立ち、つきあたりの ピンと 機械を 大きく見る。
//   手前から: 3本のレーン(木の板・光るふち)→ ピンの台と 10本ずつのピン → ピンを取る機械(よこの鉄の板と 黄色いバー)
//   → その上の 光る飾りの壁(レーンごとに1枚。点数の画面・ネオン・ピンを照らす明かり)→ 奥のクッション
//   見せ場: 飾りの壁は 鉄の板(キックバック)の上に 乗っているだけ。板の上のはしを撃つと 両どなりの壁が 画面ごと 落ちてくる。
//   物の名前は bw_ で始める(ほかの面の物と ぶつからないように)
const LANES = [-1.8, 0, 1.8], FOUL = -3.6, DECK = -9.6, END = -11.1, FY = 1.3, FTOP = 3.42;
const pickc = (a, i) => a[((i % a.length) + a.length) % a.length];
const NEON = [0xff3fa0, 0x3fe0ff, 0xffd040, 0x8a5cff];

// ピン(白い陶器・首に赤い帯)。1.4倍の大きさ。輪切りを 3本の帯で 丸く(点々に見せない)
function pin(K, P, x, z) {
  const B = K.body('bw_pin', { snd: 'pins' });
  let y = 0.06;
  [[0.1, 0.05], [0.17, 0.17], [0.13, 0.07], [0.07, 0.06, 1], [0.08, 0.04], [0.11, 0.1], [0.07, 0.03]].forEach(([w, h, red]) => {
    const c = red ? 0xc8202a : 0xf6f4f0;
    if (w < 0.15) P.b(B, x, y, z, w, h, w, 'ceramic', c, 1);   // ピン1本 = 9かたまり(何本か いっしょに 倒れても 始まってすぐ「くずれた!」に ならない)
    else {   // 太い所だけ 角を落として 丸く
      P.b(B, x, y, z, w, h, w * 0.6, 'ceramic', c, 1);
      for (const s of [-1, 1]) P.b(B, x, y, z + s * w * 0.4, w * 0.7, h, w * 0.2 + 0.002, 'ceramic', c, 1);
    }
    y += h;
  });
}
// 7つの棒の数字(ネオン)。cx = まん中、y0 = 下、s = 高さ
const SEG = { 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc' };
function digit(K, P, B, n, cx, y0, z, s, color) {
  const w = s * 0.55, t = 0.05, h = s / 2;
  const bar = { a: [cx, y0 + s - t, w, t], d: [cx, y0, w, t], g: [cx, y0 + h - t / 2, w, t] };
  const col = { f: [cx - w / 2 + t / 2, y0 + h], b: [cx + w / 2 - t / 2, y0 + h], e: [cx - w / 2 + t / 2, y0], c: [cx + w / 2 - t / 2, y0] };
  for (const k of SEG[n]) {
    if (bar[k]) { const [x, y, ww, hh] = bar[k]; P.b(B, x, y, z, ww, hh, 0.02, 'neon', color, 1); }
    else { const [x, y] = col[k]; P.b(B, x, y, z, t, h, 0.02, 'neon', color, 1); }
  }
}

export default {
  id: 'v2-bowling', no: 8,
  title: 'ボウリング場', sub: 'ピンも レーンも',
  color: '#2a3a6a', time: 60, minLight: 0.45, hp: 1.42, backdrop: 'night',
  camera: { pos: [0, 1.5, -4.9], look: [0, 0.85, -11], fov: 66 },
  light: { sky: '#7a7ac8', ground: '#3a2a5a', skyPower: 0.95, sunPower: 0.0, bg: '#06060e',
    points: [{ pos: [0, 2.2, -8.6], color: '#eef2ff', power: 16, distance: 7 }, { pos: [0, 2.9, -5.6], color: '#ff8ad0', power: 6, distance: 8 }] },
  spot: { pos: [0, 3.3, -5.6], target: [0, 0, -10.2], power: 75, angle: 0.95 },
  blast: 0.52,
  bgm: { tempo: 118, key: 'G', mood: 'groove' },
  room: { x0: -2.95, x1: 2.95, zf: -2.9, zb: -12.8, h: 3.6, wall: 0x2c2650, baseColor: 0x0c0a18,
    floor: { mat: 'carpet', colors: [0x2a2d62, 0x34245e], tile: 0.8 },
    pillarX: [-2.83, 2.83], pillarZ: [-3.4, -8.0, -12.4], pillarMat: 'metal', pillarColor: 0x3a3660, pillarSize: 0.24,
    beamColor: 0x1e1c38, ceilColor: 0x1a1934, lampX: [-1.6, 1.6], lampZ: [-6.2], lampColor: 0xeef2ff },
  props: {
    // レーン1本(木の板・ファウルライン・矢じるし・ピンの台・両側のみぞ・ピン10本)
    //   板は 'marble'(つやのある 塗った板)。木('wood')だと 撃ったときの 茶色い ほこりが レーンの上で 黒い丸いしみに 見えた
    bw_lane(K, P, o) {
      const L = K.body('bw_lanewood'), x0 = -0.53;
      P.b(L, 0, 0, FOUL - 0.03, 1.06, 0.06, 0.06, 'plastic', 0x111114, [0.265, 0.06, 0.06]);
      for (let k = 0; k < 4; k++) P.b(L, x0 + 0.1325 + k * 0.265, 0, (FOUL - 0.06 + DECK) / 2, 0.265, 0.06, FOUL - 0.06 - DECK, 'marble', k % 2 ? 0xd2a46c : 0xdcb07a, [0.265, 0.06, 0.9]);
      P.b(L, 0, 0, (DECK + END) / 2, 1.54, 0.06, DECK - END, 'marble', 0xe6c290, [0.385, 0.06, 0.5]);   // ピンの台
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
        if (k === 0 && s < 0) continue;
        const x = x0 + 0.1325 + k * 0.265 + s * 0.07, dz = Math.abs(x) * 0.6;
        P.b(L, x, 0.06, -6.6 + dz, 0.05, 0.008, 0.16, 'wood', 0x6a3a1c, 1);   // 矢じるし
        P.b(L, x, 0.06, -8.2, 0.04, 0.008, 0.04, 'wood', 0x6a3a1c, 1);        // 点
      }
      for (const s of [-1, 1]) { const G = K.body('bw_gutter'); P.b(G, s * 0.65, 0, (FOUL + DECK) / 2, 0.24, 0.03, FOUL - DECK, 'metal', 0x2a2c34, [0.24, 0.03, 1.0]); }
      const A = K.body('bw_approach');
      P.b(A, 0, 0, (-2.9 + FOUL) / 2, 1.54, 0.06, -2.9 - FOUL, 'marble', 0xc89a64, [0.385, 0.06, 0.35]);
      const sx = 0.38, sz = 0.33;
      for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) pin(K, P, (i - r / 2) * sx, DECK - 0.2 - r * sz);
    },
    // レーンの間のふち(白・上に光る線)
    bw_cap(K, P, o) {
      const C = K.body('bw_capping'), w = o.w || 0.26, z0 = FOUL + 0.7, z1 = DECK + 0.3, len = z0 - z1;
      P.b(C, 0, 0, z0 - len / 2, w, 0.1, len, 'plastic', 0xe4e4ec, [w, 0.1, 1.0]);
      const N = K.body('bw_capneon', { stick: true }); P.b(N, 0, 0.1, z0 - len / 2, 0.06, 0.025, len, 'neon', o.color || 0xff3fa0, [0.06, 0.025, 1.0]);
    },
    // ピンの台の横の 鉄の板(キックバック)。上に 飾りの壁が 乗る。前の面に 光る線
    bw_kick(K, P, o) {
      // 前の1m(飾りの箱を 支える所)と うしろは 別の物。前の部分を 横に切ると 上の箱が 落ちる
      const B = K.body('bw_kickback', { snd: 'metal', landSnd: 'rack_fall' }), w = o.w || 0.18;
      P.b(B, 0, 0, -9.6, w, FY, 1.0, 'metal', 0x22222c, [w, FY / 4, 0.5]);
      const R = K.body('bw_kickrear', { snd: 'metal' });
      P.b(R, 0, 0, -10.7, w, FY, 1.2, 'metal', 0x1c1c24, [w, FY / 4, 0.6]);
      P.b(B, 0, 0, -9.08, w, FY, 0.04, 'metal', 0x9aa0ac, [w, FY / 4, 0.04]);   // 前の銀のふち
      const N = K.body('bw_kickneon', { stick: true }); P.b(N, 0, 0.2, -9.05, 0.04, FY - 0.3, 0.02, 'neon', o.color || NEON[1], [0.04, 0.25, 0.02]);
    },
    // ピンを取る機械: 黄色と黒の しましまのバー(左右の鉄の板に はさまる)と 奥の 黒い機械の箱
    bw_machine(K, P, o) {
      const S = K.body('bw_sweep', { stick: true, snd: 'metal', landSnd: 'rack_fall' });
      P.b(S, 0, 0.86, -9.5, 1.64, 0.14, 0.06, 'paint', 0x1a1a1e, [0.41, 0.14, 0.06]);
      for (let i = 0; i < 6; i++) P.b(S, -0.68 + i * 0.27, 0.88, -9.466, 0.13, 0.1, 0.006, 'paint', 0xf0c020, 1);   // 黄色の しま
      for (const s of [-1, 1]) P.b(S, s * 0.74, 0.86, -9.9, 0.08, 0.14, 0.8, 'metal', 0x5a5c64, [0.08, 0.14, 0.4]);   // 横のうで
      //   奥の機械は 左右の 細い鉄のわく(脚)2本の上に 乗っているだけ。片方の脚を 折ると 横に 倒れる
      const M = K.body('bw_setter', { snd: 'metal', landSnd: 'heavy_land' });
      //   機械は ピンより上(0.85〜1.3m)。ピンの すき間から 脚と機械が 見える
      P.b(M, 0, 0.85, -11.55, 1.64, 0.45, 0.7, 'metal', 0x2a2a34, [0.33, 0.225, 0.35]);
      P.b(M, 0, 1.06, -11.19, 1.2, 0.2, 0.02, 'metal', 0x4a4c58, [0.3, 0.2, 0.02]);
      for (const x of [-0.5, -0.17, 0.17, 0.5]) P.b(M, x, 0.88, -11.19, 0.1, 0.18, 0.02, 'led', pickc([0xff4a3a, 0x40ff90, 0xffd040, 0x40a0ff], (x * 10 | 0) + (o.k || 0)), 1);
      for (const s of [-1, 1]) {   // 脚(わく)と その間の 黒い配線の箱(脚ではない・床に置くだけ)
        const LG = K.body('bw_setterleg', { snd: 'metal' });
        P.b(LG, s * 0.7, 0, -11.55, 0.12, 0.862, 0.5, 'metal', 0x3a3c48, [0.12, 0.431, 0.5]);
      }
      const BX = K.body('bw_setterbox'); P.b(BX, 0, 0, -11.55, 0.9, 0.4, 0.4, 'metal', 0x14141a, [0.45, 0.4, 0.4]);
    },
    // 飾りの壁 1組(レーンの上)。下の箱(左右の鉄の板に 乗る・ピンを照らす明かり・数字・ネオンのピン)と、
    //   その上に 2本の短い脚で 立つ 点数の板(画面・ネオンの線)。脚を撃つと 板だけ 落ち、鉄の板を撃つと 箱ごと 落ちる
    bw_fascia(K, P, o) {
      const w = 1.8, n = o.n, c = NEON[(n + 1) % 4], navy = 0x1a2050, yb = FY + 0.9;
      const F = K.body('bw_fascia', { landSnd: 'ceiling_fall', snd: 'plaster' });
      P.b(F, 0, FY, -9.6, w, yb - FY - 0.1, 1.0, 'plaster', navy, [0.3, 0.27, 0.5]);
      //   箱の上の ふち = かたい石(板の脚は この上に立つ。しっくいの上だと 箱の上を1発 撃っただけで 脚ごと 板が落ちた)
      P.b(F, 0, yb - 0.1, -9.6, w, 0.1, 1.0, 'stone', 0x262c58, [0.3, 0.1, 0.5]);
      const L = K.body('bw_pinlight', { stick: true, lamp: true }); P.b(L, 0, FY, -9.085, w - 0.04, 0.1, 0.03, 'lamp', 0xf4f8ff, [0.3, 0.1, 0.03]);
      const N = K.body('bw_neon', { stick: true });
      P.b(N, 0, yb - 0.09, -9.09, w - 0.1, 0.05, 0.02, 'neon', NEON[n % 4], [0.3, 0.05, 0.02]);
      digit(K, P, N, n + 1, -0.55, FY + 0.2, -9.09, 0.42, c);
      // ネオンのピンの形(胴・首・頭の3つの箱)
      P.b(N, 0.55, FY + 0.2, -9.09, 0.2, 0.22, 0.02, 'neon', NEON[(n + 3) % 4], 1);
      P.b(N, 0.55, FY + 0.42, -9.09, 0.08, 0.1, 0.02, 'neon', NEON[(n + 3) % 4], 1);
      P.b(N, 0.55, FY + 0.52, -9.09, 0.13, 0.1, 0.02, 'neon', NEON[(n + 3) % 4], 1);
      // 点数の板(2本の脚で 箱の上に立つ)
      const Bd = K.body('bw_board', { landSnd: 'tv_break', snd: 'plaster' }), by = yb + 0.16;
      //   脚は2本。かたい石の柱(金属の細い脚だと 始まって3秒で 折れて 落ちた)。片方を 折ると 板が 落ちる
      for (const x of [-0.62, 0.62]) P.b(Bd, x, yb, -9.2, 0.14, by - yb, 0.14, 'stone', 0x3a3c48, 1);
      //   板の下のはしは かたい石の帯(脚の上の しっくいが 1発で割れて 板が すぐ落ちていた)
      P.b(Bd, 0, by, -9.2, w - 0.06, 0.1, 0.16, 'stone', 0x262c58, [0.29, 0.1, 0.16]);
      P.b(Bd, 0, by + 0.1, -9.2, w - 0.06, FTOP - by - 0.1, 0.16, 'plaster', navy, [0.3, 0.32, 0.16]);
      const NB = K.body('bw_neon', { stick: true });
      P.b(NB, 0, FTOP - 0.09, -9.11, w - 0.16, 0.05, 0.02, 'neon', NEON[(n + 2) % 4], [0.3, 0.05, 0.02]);
      // 点数の画面(黒いわく+ 青い画面 + 5つの白い枠 2段 + 上の だいだいの帯)
      const S = Bd, sw = 1.5, sy = by + 0.06;   // 画面は 板と ひとつの物(1発で 画面だけ 外れて 落ちないように)
      P.b(S, 0, sy, -9.085, sw + 0.06, 0.82, 0.07, 'plastic', 0x0c0c10, [0.39, 0.41, 0.07]);
      P.b(S, 0, sy + 0.04, -9.045, sw - 0.04, 0.74, 0.01, 'screen', 0x14307a, [0.365, 0.37, 0.01]);
      P.b(S, 0, sy + 0.62, -9.037, sw - 0.1, 0.12, 0.006, 'screen', 0xff9a2a, [0.35, 0.12, 0.006]);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) {
        const strike = (i * 3 + r + n) % 4 === 0;
        P.b(S, -0.56 + i * 0.28, sy + 0.1 + r * 0.25, -9.036, 0.24, 0.2, 0.006, 'screen', strike ? 0xe82a3a : 0xdfe8ff, 1);
      }
    },
    // 飾りの壁の 左右のはし(鉄の板から 横の壁まで)
    bw_fasciaEnd(K, P, o) {
      const F = K.body('bw_fasciaend', { stick: true }), w = o.w;
      P.b(F, 0, FY, -9.6, w, FTOP - FY, 1.0, 'plaster', 0x1a2050, [w, 0.35, 0.5]);
    },
    // 奥の黒いクッション(奥の壁に貼る)
    bw_pit(K, P, o) {
      const C = K.body('bw_pit', { stick: true }), w = o.w || 5.9;
      P.b(C, 0, 0, 0, w, 1.2, 0.4, 'rubber', 0x0e0e12, [0.37, 0.4, 0.4]);
    },
    // 横の壁の ネオンの線(階段のように ずらした 光る線)
    bw_wallNeon(K, P, o) {
      const N = K.body('bw_wallneon', { stick: true }), c = o.c;
      for (let i = 0; i < 7; i++) P.b(N, (i - 3) * 0.16, 1.0 + i * 0.2, 0.01, 0.7, 0.05, 0.02, 'neon', pickc(c, i), [0.35, 0.05, 0.02]);
    },
  },
  items: [
    // レーン3本と ふち
    ['bw_lane', LANES[0], 0, 0], ['bw_lane', LANES[1], 0, 0], ['bw_lane', LANES[2], 0, 0],
    ['bw_cap', -0.9, 0, 0, { color: NEON[0] }], ['bw_cap', 0.9, 0, 0, { color: NEON[3] }],
    ['bw_cap', -2.635, 0, 0, { w: 0.13, color: NEON[2] }], ['bw_cap', 2.635, 0, 0, { w: 0.13, color: NEON[2] }],
    // ピンの台の横の 鉄の板・機械・飾りの壁
    //   鉄の板は レーンごとに 左右1枚ずつ(となりの レーンの板と 背中あわせ)。1つの箱は 自分の2枚にだけ 乗る
    ...LANES.flatMap((lx, n) => [-1, 1].map((sd) => ['bw_kick', lx + sd * 0.855, 0, 0, { w: 0.09, color: NEON[(n * 2 + (sd > 0 ? 1 : 0)) % 4] }])),
    ['bw_machine', LANES[0], 0, 0, { k: 0 }], ['bw_machine', LANES[1], 0, 0, { k: 1 }], ['bw_machine', LANES[2], 0, 0, { k: 2 }],
    ['bw_fascia', LANES[0], 0, 0, { n: 0 }], ['bw_fascia', LANES[1], 0, 0, { n: 1 }], ['bw_fascia', LANES[2], 0, 0, { n: 2 }],
    ['bw_fasciaEnd', -2.82, 0, 0, { w: 0.26 }], ['bw_fasciaEnd', 2.82, 0, 0, { w: 0.26 }],
    ['bw_pit', 0, -12.6, 0],
    // 横の壁の ネオン
    ['bw_wallNeon', -2.95, -6.4, 1, { c: [NEON[0], NEON[3]] }], ['bw_wallNeon', 2.95, -6.4, 3, { c: [NEON[1], NEON[2]] }],
  ],
};
