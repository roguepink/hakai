// 4面「大きな倉庫」(v2)。天井の高い倉庫。通路の左右に 背の高い鉄の棚(パレットラック)、
//   通路にフォークリフト(人は乗っていない)、つきあたりに 2段に積んだコンテナ。夕方の光が高い窓から入る。
//   棚の脚を撃つと その段が荷物ごと崩れる。棚の列の中に立つ鉄の柱4本を壊すと天井が落ちる。
//   物の名前はほかの面とぶつからないように 頭に sk_ をつける(props は全部の面で共通の箱に入るため)
let sd = 23; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[(rnd() * a.length) | 0];
const KRAFT = [0xb8956a, 0xa8865c, 0xc4a478, 0x9c7c54, 0xb08c60];

// 木のパレット(はば w・奥 d)。y0 = 下の高さ。B = 物
function pallet(K, P, B, cx, y0, cz, w, d) {
  for (const z of [-d / 2 + 0.05, 0, d / 2 - 0.05]) P.b(B, cx, y0, cz + z, w, 0.07, 0.1, 'wood', 0x9a7a52, [w, 0.07, 0.1]);
  for (let i = 0; i < 4; i++) P.b(B, cx - w / 2 + 0.07 + i * (w - 0.14) / 3, y0 + 0.07, cz, 0.14, 0.03, d, 'wood', 0xb08c62, [0.14, 0.03, d]);
}
// パレットの上の荷物(段ボールの山・ラップで巻いたもの・小さなドラム缶)
function load(K, P, cx, y0, cz, w, d, maxH, kind) {
  if (kind === 2) {   // 青いプラスチックの箱
    const nl = Math.max(1, Math.floor(maxH / 0.32));
    for (let l = 0; l < nl; l++) for (const dx of [-w / 4, w / 4]) for (const dz of [-d / 4, d / 4]) {
      const B = K.body('sk_crate'); P.b(B, cx + dx, y0 + l * 0.32, cz + dz, w / 2 - 0.02, 0.32, d / 2 - 0.02, 'plastic', 0x2a6ab8, 1);
    }
    return;
  }
  if (kind === 3) {   // ラップで巻いた ひとかたまり
    const B = K.body('sk_wrap'), h = Math.min(maxH, 0.9 + rnd() * 0.4);
    P.b(B, cx, y0, cz, w - 0.04, h, d - 0.04, 'plastic', pick([0xd8d4cc, 0xe4e0d6, 0xc8d0d8]), [0.5, 0.35, 0.45]);
    return;
  }
  const nl = Math.max(1, Math.min(3, Math.floor(maxH / 0.4)));
  for (let l = 0; l < nl; l++) for (const dx of [-w / 4, w / 4]) for (const dz of [-d / 4, d / 4]) {
    if (l === nl - 1 && rnd() < 0.3) continue;
    const B = K.body('sk_box'), h = 0.4, c = pick(KRAFT);
    P.b(B, cx + dx, y0 + l * 0.4, cz + dz, w / 2 - 0.02, h, d / 2 - 0.02, 'paper', c, 1);
    if (rnd() < 0.5) P.b(B, cx + dx, y0 + l * 0.4 + h * 0.4, cz + dz + d / 4 - 0.008, w / 2 - 0.1, 0.06, 0.004, 'paper', pick([0x2a4a8a, 0xc83a2a, 0x3a3a3a]), 1);
  }
}

export default {
  id: 'v2-souko', no: 4,
  title: '大きな倉庫', sub: '高い棚を ドミノたおし',
  color: '#6a5a2a', time: 60, hp: 1.18, backdrop: 'dusk',
  camera: { pos: [0, 1.7, 0.3], look: [0, 1.85, -12] },
  light: { sky: '#ffe2c0', ground: '#3a3630', skyPower: 0.55, sunPower: 0.45, sunColor: '#ffb070', sun: [-0.3, 0.5, -1], bg: '#2a2018',
    points: [{ pos: [0, 4.4, -4.5], color: '#ffe8c8', power: 9, distance: 12 }, { pos: [0, 4.4, -11], color: '#ffd8a8', power: 9, distance: 12 }] },
  spot: { pos: [0, 5.2, -3.0], target: [0, 0.5, -10.0], power: 70, angle: 1.0 },
  blast: 0.58,
  bgm: { tempo: 100, key: 'E', mood: 'drive' },
  room: { x0: -3.2, x1: 3.2, zf: 0.5, zb: -15.0, h: 5.5, wall: 0x8a8e94, wallMat: 'metal', baseColor: 0x3a3c40,
    windowsB: [[-2.75, -0.6]], winY: [2.9, 5.0], glass: 0xffd8a8,
    floor: { mat: 'concrete', colors: [0x8a8884, 0x84827e], tile: 1.0 },
    pillarX: [-2.075, 2.075], pillarZ: [-5.0, -10.5], pillarMat: 'metal', pillarColor: 0x5a6a7a, pillarSize: 0.42,
    beamColor: 0x6a7480, ceilColor: 0x9aa0a6, ceilMat: 'metal', lamps: 'none' },
  props: {
    // 床の黄色い線(割合に数えない)
    sk_lines(K, P) {
      const L = K.body('sk_lines', { cnt: false });
      for (const x of [-1.4, 1.4]) P.b(L, x, 0, -7.4, 0.1, 0.01, 15.6, 'paint', 0xe8c020, [0.1, 0.01, 1.0]);
      for (let z = -1; z > -12; z -= 1.6) P.b(L, 0, 0, z, 0.5, 0.01, 0.12, 'paint', 0xe8c020, 1);
    },
    // 鉄の棚の1区画(長さ w・奥 d・高さ h)。前 = +z。レベル lv の高さに はりを渡し、パレットと荷物を乗せる
    sk_rackBay(K, P, o) {
      const w = o.w || 2.4, d = o.d || 1.05, h = o.h || 4.5, lv = o.lv || [1.35, 2.75, 4.1];
      // 脚は4本とも別の物(床に立つ)。はりの段も段ごとに別の物で、脚の小さな受け金具の上に乗る。
      //   → 脚を撃つと 脚の上が倒れ、はりの片はしが支えをなくして 荷物ごと落ちる
      const blue = 0x2a5aa8, org = 0xe8701a, px = w / 2 - 0.06, pz = d / 2 - 0.06;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const R = K.body('sk_rack', { landSnd: 'rack_fall', snd: 'metal' });
        P.b(R, sx * px, 0, sz * pz, 0.12, h, 0.12, 'metal', blue, [0.12, 0.45, 0.12]);
        P.b(R, sx * px, 0, sz * pz, 0.2, 0.02, 0.2, 'metal', 0x3a3c40, 1);
        for (const y of lv) P.b(R, sx * (px - 0.1), y - 0.06, sz * pz, 0.08, 0.06, 0.1, 'metal', blue, 1);
        for (let y = 0.5; y < h - 0.3; y += 0.9) if (sz < 0) P.b(R, sx * px, y, 0, 0.06, 0.05, d - 0.24, 'metal', blue, [0.06, 0.05, d / 2]);
      }
      for (const y of lv) {
        const Lv = K.body('sk_rackLevel', { landSnd: 'rack_fall', snd: 'metal' });
        for (const sz of [-1, 1]) P.b(Lv, 0, y, sz * pz, w - 0.24, 0.12, 0.1, 'metal', org, [0.4, 0.12, 0.1]);
        for (const x of [-w / 4, w / 4]) P.b(Lv, x, y + 0.06, 0, 0.05, 0.04, d - 0.22, 'metal', 0x8a8c90, [0.05, 0.04, d / 2]);
      }
      // 荷物: 下(床)と各レベルに パレット2枚
      const ys = [0].concat(lv.map((y) => y + 0.12));
      for (let k = 0; k < ys.length; k++) {
        const top = k + 1 < ys.length ? ys[k + 1] - 0.12 : h + 0.6;
        for (const x of [-w / 4, w / 4]) {
          if (rnd() < 0.1) continue;
          const B = K.body('sk_pallet');
          pallet(K, P, B, x, ys[k], 0, w / 2 - 0.16, d - 0.1);
          load(K, P, x, ys[k] + 0.1, 0, w / 2 - 0.2, d - 0.16, top - ys[k] - 0.25, (rnd() * 4) | 0);
        }
      }
    },
    // ドラム缶(立てて置く)
    sk_drum(K, P, o) {
      const B = K.body('sk_drum', { snd: 'barrel' }), c = o.c || 0x2a5aa8, h = 0.88;
      P.b(B, 0, 0, 0, 0.42, h, 0.42, 'metal', c, [0.21, h / 3, 0.21]);
      P.b(B, 0, 0.02, 0, 0.58, h - 0.04, 0.26, 'metal', c, [0.29, (h - 0.04) / 3, 0.26]);
      P.b(B, 0, 0.02, 0, 0.26, h - 0.04, 0.58, 'metal', c, [0.26, (h - 0.04) / 3, 0.29]);
      for (const y of [0.28, 0.58]) { P.b(B, 0, y, 0, 0.6, 0.03, 0.28, 'metal', 0x2a2a2c, [0.3, 0.03, 0.28]); P.b(B, 0, y, 0, 0.28, 0.03, 0.6, 'metal', 0x2a2a2c, [0.28, 0.03, 0.3]); }
      P.b(B, 0.1, h, 0.08, 0.07, 0.02, 0.07, 'metal', 0x9a9ca0, 1);
      P.b(B, 0, 0.4, 0.3, 0.2, 0.16, 0.012, 'paper', 0xf0f0e8, 1);
    },
    // フォークリフト(オリジナルの形・人は乗せない)。前 = +z(フォークの側)。lift = 荷物の高さ
    sk_forklift(K, P, o) {
      const F = K.body('sk_forklift', { snd: 'metal' }), yel = 0xe8b81a, lift = o.lift || 0.9;
      // 車体と重り
      P.b(F, 0, 0.18, -0.1, 1.1, 0.55, 1.5, 'paint', yel, [0.22, 0.275, 0.25]);
      P.b(F, 0, 0.18, -0.95, 1.12, 0.85, 0.35, 'paint', 0x2a2a2c, [0.28, 0.28, 0.35]);
      P.b(F, 0, 0.73, -0.3, 0.9, 0.08, 0.9, 'paint', yel, [0.3, 0.08, 0.3]);
      // いす(人はいない)とハンドル
      P.b(F, 0, 0.81, -0.45, 0.46, 0.1, 0.42, 'rubber', 0x1a1a1c, [0.23, 0.1, 0.21]);
      P.b(F, 0, 0.91, -0.64, 0.46, 0.4, 0.08, 'rubber', 0x1a1a1c, [0.23, 0.2, 0.08]);
      P.b(F, 0, 0.81, 0.1, 0.06, 0.4, 0.06, 'metal', 0x2a2a2c, [0.06, 0.2, 0.06]);
      P.b(F, 0, 1.21, 0.1, 0.3, 0.03, 0.12, 'rubber', 0x1a1a1c, 1);
      // 屋根の囲い(4本の柱と屋根)
      for (const x of [-0.5, 0.5]) for (const z of [-0.75, 0.42]) P.b(F, x, 0.81, z, 0.06, 1.25, 0.06, 'metal', 0x2a2a2c, [0.06, 0.31, 0.06]);
      for (let i = 0; i < 5; i++) P.b(F, 0, 2.06, -0.75 + i * 0.3, 1.06, 0.05, 0.06, 'metal', 0x2a2a2c, [0.35, 0.05, 0.06]);
      P.b(F, 0, 2.06, -0.17, 0.06, 0.05, 1.23, 'metal', 0x2a2a2c, [0.06, 0.05, 0.4]);
      // 車輪
      for (const x of [-0.5, 0.5]) for (const z of [0.42, -0.75]) { P.b(F, x * 1.12, 0, z, 0.24, 0.42, 0.34, 'rubber', 0x18181a, [0.24, 0.21, 0.17]); P.b(F, x * 1.17, 0.14, z, 0.04, 0.14, 0.14, 'metal', 0xb8bcc2, 1); }
      // 前のマスト(2本のレール)とフォーク
      for (const x of [-0.34, 0.34]) P.b(F, x, 0.1, 0.72, 0.1, 2.2, 0.12, 'metal', 0x3a3c40, [0.1, 0.275, 0.12]);
      P.b(F, 0, 2.2, 0.72, 0.78, 0.1, 0.12, 'metal', 0x3a3c40, [0.39, 0.1, 0.12]);
      P.b(F, 0, lift, 0.82, 0.86, 0.3, 0.08, 'metal', 0x2a2a2c, [0.29, 0.3, 0.08]);
      for (const x of [-0.25, 0.25]) P.b(F, x, lift, 1.26, 0.1, 0.05, 0.8, 'metal', 0x3a3c40, [0.1, 0.05, 0.4]);
      // 回転灯(光る)
      const L = K.body('sk_beacon', { lamp: true }); P.b(L, 0.4, 2.11, -0.75, 0.1, 0.08, 0.1, 'lamp', 0xff9020, 1);
      // フォークの上の パレットと荷物
      const B = K.body('sk_pallet'); pallet(K, P, B, 0, lift + 0.05, 1.26, 0.95, 0.9);
      load(K, P, 0, lift + 0.15, 1.26, 0.9, 0.86, 0.85, 0);
    },
    // コンテナ(長さ w・高さ h・奥 2.44)。前 = +z の長い面が でこぼこの鉄板
    sk_container(K, P, o) {
      const w = o.w || 6, h = o.h || 2.55, d = 2.44, c = o.c || 0x9a3a2a, C = K.body('sk_container', { snd: 'metal', landSnd: 'heavy_land' });
      const dk = (c >> 1) & 0x7f7f7f;
      P.b(C, 0, 0, 0, w, 0.15, d, 'metal', dk, [0.6, 0.15, 0.61]);                         // 床
      P.b(C, 0, h - 0.12, 0, w, 0.12, d, 'metal', c, [0.6, 0.12, 0.61]);                 // 屋根
      P.b(C, 0, 0.15, -d / 2 + 0.04, w, h - 0.27, 0.08, 'metal', c, [0.6, 0.6, 0.08]);   // 後ろ
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) P.b(C, x, 0.15, 0, 0.1, h - 0.27, d - 0.16, 'metal', c, [0.1, 0.38, 0.4]);   // 両はし
      // 前: でこぼこの鉄板(山と谷)
      const n = Math.round((w - 0.3) / 0.15);
      for (let i = 0; i < n; i++) P.b(C, -w / 2 + 0.15 + (i + 0.5) * (w - 0.3) / n, 0.15, d / 2 - (i % 2 ? 0.07 : 0.04), (w - 0.3) / n, h - 0.27, 0.08, 'metal', i % 2 ? dk : c, [(w - 0.3) / n, (h - 0.27) / 5, 0.08]);
      // 四すみの金具
      for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const y of [0, h - 0.18]) P.b(C, x, y, d / 2 - 0.05, 0.2, 0.18, 0.12, 'metal', 0x3a3a3c, 1);
    },
    // 天井からの 大きな照明(小梁につるす)
    sk_lamp(K, P, o) {
      const L = K.body('sk_lamp', { stick: true, lamp: true, landSnd: 'glass_small' }), top = o.top, len = o.len || 0.8;
      P.b(L, 0, top - len, 0, 0.03, len, 0.03, 'metal', 0x2a2a2c, [0.03, 0.4, 0.03]);
      P.b(L, 0, top - len - 0.14, 0, 0.18, 0.14, 0.18, 'metal', 0x6a6c70, 1);
      P.b(L, 0, top - len - 0.3, 0, 0.6, 0.16, 0.6, 'metal', 0x9aa0a6, [0.3, 0.16, 0.3]);
      P.b(L, 0, top - len - 0.34, 0, 0.44, 0.04, 0.44, 'lamp', 0xfff0d0, [0.22, 0.04, 0.22]);
    },
    // 空のパレットの山
    sk_palletStack(K, P, o) {
      for (let i = 0; i < (o.n || 6); i++) { const B = K.body('sk_pallet'); pallet(K, P, B, (i % 2) * 0.03, i * 0.1, 0, 1.1, 0.95); }
    },
    // 床に置いた荷物(パレット+荷物)
    sk_floorLoad(K, P, o) {
      const B = K.body('sk_pallet'); pallet(K, P, B, 0, 0, 0, 1.1, 0.95);
      load(K, P, 0, 0.1, 0, 1.06, 0.9, o.h || 1.2, o.kind || 0);
    },
  },
  items: [
    ['sk_lines', 0, 0, 0],
    // 左右の鉄の棚(左 = 通路を向く rot 1・右 = rot 3)
    ['sk_rackBay', -2.075, -3.62, 1, { w: 2.3 }], ['sk_rackBay', -2.075, -6.38, 1, { w: 2.3 }], ['sk_rackBay', -2.075, -8.9, 1, { w: 2.74 }], ['sk_rackBay', -2.075, -11.815, 1, { w: 2.17 }],
    ['sk_rackBay', 2.075, -3.62, 3, { w: 2.3 }], ['sk_rackBay', 2.075, -6.38, 3, { w: 2.3 }], ['sk_rackBay', 2.075, -8.9, 3, { w: 2.74 }], ['sk_rackBay', 2.075, -11.815, 3, { w: 2.17 }],
    // つきあたり: 2段のコンテナ
    ['sk_container', -0.15, -13.75, 0, { w: 6.0, c: 0x9a3a2a }],
    ['sk_container', 0.65, -13.75, 0, { y: 2.55, w: 5.0, h: 2.45, c: 0x2a5a8a }],
    // 通路: フォークリフトと 床の荷物
    ['sk_forklift', 0.15, -6.6, 0, { lift: 1.8 }],
    ['sk_floorLoad', -0.85, -11.4, 0, { h: 1.3, kind: 3 }], ['sk_floorLoad', 0.6, -11.6, 0, { h: 1.0, kind: 2 }],
    // 手前: ドラム缶と パレットの山と荷物
    ['sk_drum', -1.0, -2.5, 0, { c: 0x2a5aa8 }], ['sk_drum', -0.38, -2.75, 0, { c: 0xc83a2a }], ['sk_drum', -0.95, -3.15, 0, { c: 0x2a5aa8 }],
    ['sk_drum', -1.0, -2.5, 0, { y: 0.88, c: 0xe8b81a }],
    ['sk_palletStack', 0.85, -2.4, 0, { n: 7 }],
    ['sk_floorLoad', 0.95, -3.95, 0, { h: 1.2, kind: 0 }],
    // 天井の照明
    ['sk_lamp', 0, -2.8, 0, { top: 5.4, len: 1.0 }], ['sk_lamp', 0, -7.3, 0, { top: 5.4, len: 1.0 }], ['sk_lamp', 0, -11.8, 0, { top: 5.4, len: 0.7 }],
    ['sk_lamp', -1.0, -5.8, 0, { top: 5.4, len: 0.6 }], ['sk_lamp', 1.0, -10.3, 0, { top: 5.4, len: 0.6 }],
  ],
};
