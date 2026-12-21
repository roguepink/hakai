// 4面「大きな倉庫」(v2・エリア制)。天井の高い倉庫。夕方の光が高い窓から入る。
//   エリア1 通路の手前: 左右に背の高い鉄の棚(パレットラック)、通路にフォークリフト(▼・人は乗っていない)。
//   エリア2 通路の奥(まっすぐ前へ): 棚の続きと、つきあたりに2段に積んだコンテナ(▼)。
//   エリア3 荷さばき場(右を向く): こちらを向いたトラック(▼・荷台に荷物)、シャッター、手押しの台車。
//   エリア4 冷凍倉庫(奥へ): 氷の山(▼ 1つずつ割れる)、壁の冷凍機(▼)、白い冷凍の箱。
//   エリア5 仕分け場(左へ・さいご): 天井クレーンと つりあげた鉄のコイル(▼)、段ボールの大きな山(▼)、ベルトコンベヤー。
//   カメラに映らない物・飾りは { free: true }(こわせるが「のこり○個」に数えない)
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
  title: '大きな倉庫', sub: '通路 → 奥 → 荷さばき場 → 冷凍倉庫 → 仕分け場',
  color: '#6a5a2a', hp: 1.18, backdrop: 'dusk', starTime: 15,
  camera: { pos: [0, 1.7, 0.3], look: [0, 1.85, -12] },
  light: { sky: '#ffe2c0', ground: '#3a3630', skyPower: 0.55, sunPower: 0.45, sunColor: '#ffb070', sun: [-0.3, 0.5, -1], bg: '#2a2018',
    points: [{ pos: [0, 4.4, -4.5], color: '#ffe8c8', power: 9, distance: 12 }, { pos: [0, 4.4, -11], color: '#ffd8a8', power: 9, distance: 12 }] },
  spot: { pos: [0, 5.2, -3.0], target: [0, 0.5, -10.0], power: 70, angle: 1.0 },
  blast: 0.58,
  bgm: { tempo: 100, key: 'E', mood: 'drive' },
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
    // 間の壁の 飾り(下の しま模様・区画の札・時計)。壁の前の面に はる
    sk_wallbits(K, P, o) {
      const B = K.body('sk_wallbits', { stick: true, snd: 'metal' }), w = o.w || 6.2;
      for (let k = 0; k < Math.round(w / 0.3); k++) P.b(B, -w / 2 + 0.15 + k * 0.3, 0, 0.015, 0.3, 0.3, 0.03, 'paint', k % 2 ? 0x1a1a1c : 0xe8c020, 1);
      P.b(B, -0.6, 2.9, 0.015, 1.1, 0.8, 0.03, 'paint', 0xf2f2ee, [0.37, 0.27, 0.03]);
      P.b(B, -0.6, 3.0, 0.035, 0.5, 0.6, 0.012, 'paint', 0x2a5aa8, 1); P.b(B, -0.6, 2.95, 0.035, 1.0, 0.04, 0.012, 'paint', 0x2a5aa8, 1);
      P.b(B, 0.9, 3.0, 0.02, 0.5, 0.5, 0.04, 'plastic', 0x2a2a2c, 1); P.b(B, 0.9, 3.04, 0.045, 0.42, 0.42, 0.012, 'paint', 0xf6f6f2, 1);
      P.b(B, 0.9, 3.25, 0.054, 0.025, 0.16, 0.008, 'paint', 0x1a1a1c, 1); P.b(B, 0.95, 3.25, 0.054, 0.12, 0.025, 0.008, 'paint', 0x1a1a1c, 1);
      const F = K.body('sk_extinguisher', { stick: true, snd: 'metal' }); P.b(F, 1.3, 0.6, 0.05, 0.36, 0.7, 0.1, 'metal', 0xc8302a, [0.18, 0.35, 0.1]); P.b(F, 1.3, 0.75, 0.104, 0.22, 0.4, 0.012, 'glass', 0xc8dce8, 1);
    },
    // ---------- エリア3: 荷さばき場 ----------
    // トラック(こちら = -x を向く。前 = 運転席。人は乗せない・文字なし)。長さ L・荷台は 銀の箱
    sk_truck(K, P, o) {
      const L = o.len || 6.2, W = 2.3, wh = 0.5, cabL = 1.7, bx0 = -L / 2 + cabL + 0.15;   // 物の中: 前 = +z(カメラ側)
      const F = K.body('sk_chassis', { stick: true, snd: 'metal', landSnd: 'heavy_land' });
      for (const x of [-0.45, 0.45]) P.b(F, x, wh * 0.6, 0, 0.16, 0.22, L - 0.3, 'metal', 0x1a1a1c, [0.16, 0.22, 0.5]);   // はしご形の わく
      for (let k = 0; k < 5; k++) P.b(F, 0, wh * 0.6, -L / 2 + 0.6 + k * (L - 1.2) / 4, 0.9, 0.12, 0.12, 'metal', 0x1a1a1c, [0.3, 0.12, 0.12]);
      // 車輪(前2・後ろ4)。黒いゴム + 銀のホイール
      for (const [z, n] of [[L / 2 - 1.0, 1], [-L / 2 + 1.5, 2]]) for (const sx of [-1, 1]) for (let k = 0; k < n; k++) {
        const x = sx * (W / 2 - 0.22 - k * 0.3), Wl = K.body('sk_wheel', { snd: 'rubber' });
        P.b(Wl, x, 0, z, 0.28, wh * 2, wh * 1.3, 'rubber', 0x141416, [0.14, wh * 0.66, wh * 0.65]);
        P.b(Wl, x, 0.08, z, 0.28, wh * 2 - 0.16, wh * 1.7, 'rubber', 0x141416, [0.14, wh * 0.6, wh * 0.85]);
        P.b(Wl, x + sx * 0.145, wh - 0.18, z, 0.012, 0.36, 0.36, 'chrome', 0xc8ccd0, 1);
      }
      // 運転席(白)・大きい前のガラス(細かく割れる)・横の窓・ライト・格子・バンパー・ミラー
      const C = K.body('sk_cab', { snd: 'car_panel' }), cz = L / 2 - cabL / 2, cy = wh * 0.6 + 0.22, wc = 0xf2f2ee;
      P.b(C, 0, cy, cz, W, 1.0, cabL, 'paint', wc, [0.33, 0.25, 0.28]);
      for (const sx of [-1, 1]) P.b(C, sx * (W / 2 - 0.04), cy + 1.0, cz - 0.15, 0.08, 1.05, cabL - 0.3, 'paint', wc, [0.08, 0.26, 0.28]);   // 横の壁
      P.b(C, 0, cy + 1.0, L / 2 - cabL + 0.05, W - 0.16, 1.05, 0.1, 'paint', 0x2a2c30, [0.33, 0.26, 0.1]);   // 後ろの壁(中は暗い)
      P.b(C, 0, cy + 2.05, cz - 0.1, W - 0.1, 0.12, cabL - 0.4, 'paint', 0xe0e0dc, [0.3, 0.12, 0.3]);   // 屋根
      for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) P.b(C, x, cy + 1.0, L / 2 - 0.3, 0.12, 1.05, 0.12, 'paint', wc, [0.12, 0.26, 0.12]);   // 前の柱
      P.b(C, 0, cy + 0.08, L / 2 + 0.01, W - 0.3, 0.5, 0.04, 'metal', 0x2a2c30, [0.25, 0.1, 0.04]);   // 格子
      for (let k = 0; k < 4; k++) P.b(C, 0, cy + 0.14 + k * 0.11, L / 2 + 0.035, W - 0.4, 0.03, 0.012, 'chrome', 0xb8bcc2, [0.4, 0.03, 0.012]);
      for (const sx of [-1, 1]) {
        P.b(C, sx * (W / 2 - 0.22), cy + 0.2, L / 2 + 0.01, 0.3, 0.2, 0.04, 'lamp', 0xfff6d8, 1);   // 前のライト
        P.b(C, sx * (W / 2 - 0.08), cy + 0.2, L / 2 + 0.01, 0.08, 0.2, 0.04, 'lamp', 0xffa020, 1);   // 曲がる合図
        P.b(C, sx * (W / 2 + 0.12), cy + 1.35, L / 2 - 0.45, 0.24, 0.05, 0.05, 'metal', 0x2a2a2c, 1);   // ミラーの腕
        P.b(C, sx * (W / 2 + 0.22), cy + 1.1, L / 2 - 0.45, 0.08, 0.38, 0.2, 'paint', 0x1a1a1c, 1);   // ミラー
        P.b(C, sx * (W / 2 + 0.006), cy + 0.3, cz - 0.2, 0.012, 0.5, 0.06, 'chrome', 0xc8ccd0, 1);   // 取っ手
      }
      const B2 = K.body('sk_bumper', { stick: true, snd: 'metal' }); P.b(B2, 0, cy - 0.32, L / 2 - 0.1, W + 0.06, 0.3, 0.22, 'metal', 0x3a3c40, [0.33, 0.15, 0.22]);
      P.b(B2, 0, cy - 0.27, L / 2 + 0.01, 0.5, 0.2, 0.02, 'paint', 0xf4f4ee, [0.25, 0.2, 0.02]); P.b(B2, 0, cy - 0.25, L / 2 + 0.024, 0.44, 0.03, 0.008, 'paint', 0x2a6a3a, 1);   // 番号の板(文字なし)
      for (let k = 0; k < 3; k++) P.b(C, -0.35 + k * 0.35, cy + 2.17, L / 2 - 0.45, 0.16, 0.06, 0.08, 'lamp', 0xffa020, 1);   // 屋根の上の 小さな明かり
      const G = K.body('sk_windshield', { shatter: true, stick: true, once: 'car_glass' });
      P.b(G, 0, cy + 1.04, L / 2 - 0.3, W - 0.24, 0.95, 0.02, 'glass', 0x4a6a80, [0.1, 0.1, 0.02]);
      for (const sx of [-1, 1]) P.b(G, sx * (W / 2 + 0.002), cy + 1.08, cz - 0.05, 0.02, 0.7, 0.9, 'glass', 0x4a6a80, [0.02, 0.1, 0.1]);
      const In = K.body('sk_cabin', { snd: 'plastic' });   // 中: ハンドルと いす(人はいない)
      P.b(In, 0, cy + 1.0, L / 2 - 0.5, W - 0.16, 0.14, 0.34, 'plastic', 0x2a2c30, [0.3, 0.14, 0.34]);   // 前の台
      P.b(In, 0.45, cy + 1.14, L / 2 - 0.6, 0.06, 0.2, 0.06, 'metal', 0x2a2a2c, 1); P.b(In, 0.45, cy + 1.34, L / 2 - 0.62, 0.42, 0.05, 0.1, 'rubber', 0x1a1a1c, 1);   // ハンドル
      for (const x of [-0.5, 0.45]) { P.b(In, x, cy + 1.0, L / 2 - 1.3, 0.55, 0.14, 0.5, 'fabric', 0x2a3a5a, 1); P.b(In, x, cy + 1.14, L / 2 - 1.5, 0.55, 0.65, 0.12, 'fabric', 0x2a3a5a, 1); }   // いす(人はいない)
      // 荷台(銀の箱)。横の板に たての すじ・後ろは シャッターの奥へ
      const Bx = K.body('sk_cargo', { snd: 'car_panel', landSnd: 'heavy_land' }), by = wh * 0.6 + 0.22, bh = 2.35, bl = L / 2 - cabL - 0.05 - (-L / 2);
      P.b(Bx, 0, by, -L / 2 + bl / 2, W + 0.1, 0.1, bl, 'metal', 0x6a6e74, [0.4, 0.1, 0.5]);   // 床
      P.b(Bx, 0, by + 0.1, L / 2 - cabL - 0.12, W + 0.1, bh, 0.08, 'metal', 0xd8dce0, [0.35, 0.3, 0.08]);   // 前の板
      for (const sx of [-1, 1]) {
        P.b(Bx, sx * (W / 2 + 0.01), by + 0.1, -L / 2 + bl / 2, 0.08, bh, bl - 0.16, 'metal', 0xd8dce0, [0.08, 0.3, 0.4]);
        for (let k = 0; k < 9; k++) P.b(Bx, sx * (W / 2 + 0.055), by + 0.1, -L / 2 + 0.2 + k * (bl - 0.4) / 8, 0.012, bh, 0.05, 'metal', 0xb8bcc2, [0.012, 0.3, 0.05]);
      }
      P.b(Bx, 0, by + 0.1 + bh, -L / 2 + bl / 2, W + 0.1, 0.08, bl, 'metal', 0xc8ccd0, [0.4, 0.08, 0.5]);   // 屋根
      for (const sx of [-1, 1]) P.b(Bx, sx * (W / 2 + 0.06), by + bh * 0.85, L / 2 - cabL - 0.1, 0.012, 0.08, 0.06, 'lamp', 0xffa020, 1);   // 角の小さな明かり
      // 荷台の上の 箱の名札(色の帯だけ)
      const S = K.body('sk_stripe', { stick: true }); for (const sx of [-1, 1]) { P.b(S, sx * (W / 2 + 0.065), by + 0.5, -L / 2 + bl / 2, 0.012, 0.18, bl - 0.6, 'paint', 0x2a6ad8, [0.012, 0.18, 0.5]); P.b(S, sx * (W / 2 + 0.065), by + 0.72, -L / 2 + bl / 2, 0.012, 0.06, bl - 0.6, 'paint', 0xe8402a, [0.012, 0.06, 0.5]); }
    },
    // 巻き上げのシャッター(しま模様の わく・横の すじ)。壁に はる
    sk_shutter(K, P, o) {
      const w = o.w || 3.6, h = o.h || 4.0, S = K.body('sk_shutter', { stick: true, snd: 'metal' });
      for (let k = 0; k < Math.round(h / 0.15); k++) P.b(S, 0, k * 0.15, 0.03, w, 0.15, 0.04 + (k % 2) * 0.01, 'metal', k % 2 ? 0xa8aeb4 : 0x98a0a8, [0.4, 0.15, 0.05]);
      P.b(S, 0, h, 0.06, w + 0.3, 0.5, 0.1, 'metal', 0x5a6068, [0.4, 0.25, 0.1]);   // 巻き取りの箱
      for (const sx of [-1, 1]) for (let k = 0; k < Math.round(h / 0.3); k++) P.b(S, sx * (w / 2 + 0.1), k * 0.3, 0.04, 0.2, 0.3, 0.06, 'paint', k % 2 ? 0xe8c020 : 0x1a1a1c, [0.2, 0.3, 0.06]);
      const B = K.body('sk_dockpad', { stick: true, snd: 'rubber' }); for (const sx of [-1, 1]) P.b(B, sx * (w / 2 - 0.3), 0.9, 0.12, 0.25, 0.35, 0.18, 'rubber', 0x111111, 1);
    },
    // 手押しの台車(パレット用・赤)。前 = +z(にぎる所の反対)
    sk_jack(K, P, o) {
      const J = K.body('sk_jack', { snd: 'metal' }), c = 0xc8302a;
      for (const x of [-0.25, 0.25]) P.b(J, x, 0.03, 0.3, 0.16, 0.06, 1.1, 'metal', c, [0.16, 0.06, 0.37]);
      for (const x of [-0.25, 0.25]) P.b(J, x, 0, 0.75, 0.1, 0.03, 0.08, 'rubber', 0x1a1a1c, 1);
      P.b(J, 0, 0.03, -0.35, 0.66, 0.3, 0.22, 'metal', c, [0.33, 0.15, 0.22]);
      P.b(J, 0, 0, -0.38, 0.2, 0.06, 0.2, 'rubber', 0x1a1a1c, 1);
      P.b(J, 0, 0.33, -0.38, 0.07, 0.8, 0.07, 'metal', c, [0.07, 0.27, 0.07]);
      P.b(J, 0, 1.13, -0.38, 0.36, 0.05, 0.06, 'rubber', 0x1a1a1c, 1);
    },
    // 机(受付の台・書類・パソコン・電話)
    sk_desk(K, P, o) {
      const D = K.body('sk_desk', { snd: 'metal' });
      P.b(D, 0, 0, 0, 1.4, 0.74, 0.7, 'metal', 0x8a9098, [0.35, 0.25, 0.35]);
      P.b(D, 0, 0.74, 0, 1.5, 0.04, 0.76, 'wood', 0xb89a74, [0.25, 0.04, 0.25]);
      const M = K.body('sk_pc', { snd: 'tv_break' }); P.b(M, -0.3, 0.78, -0.15, 0.12, 0.18, 0.1, 'plastic', 0x1a1a1c, 1); P.b(M, -0.3, 0.96, -0.17, 0.52, 0.32, 0.04, 'plastic', 0x1a1a1c, [0.26, 0.16, 0.04]); P.b(M, -0.3, 0.98, -0.148, 0.46, 0.26, 0.006, 'screen', 0x7ab8f0, 1);
      const Pp = K.body('sk_papers', { snd: 'paper' }); for (let k = 0; k < 3; k++) P.b(Pp, 0.3 + k * 0.03, 0.78 + k * 0.012, 0.05 - k * 0.02, 0.3, 0.012, 0.4, 'paper', k % 2 ? 0xf6f6f2 : 0xe8e4d8, 1);
      P.b(Pp, 0.32, 0.816, 0.05, 0.22, 0.012, 0.06, 'metal', 0x8a8c90, 1);
      const T = K.body('sk_phone', { snd: 'plastic' }); P.b(T, 0.5, 0.78, -0.22, 0.2, 0.08, 0.18, 'plastic', 0x2a2c30, 1);
    },
    // ---- ここから エリア4(冷凍倉庫)・エリア5(仕分け場とクレーン)の物 ----
    // 氷の山(青白い 氷のかたまりを 積む。1つずつ 割れる)
    sk_ice(K, P, o) {
      //   氷の かたまり 1つ = 中の 白っぽい しん(不透明・白〜水色の むら)+ まわりの すける 氷 + 上の 霜。いちばん上の段は 高さと 位置を 不ぞろいに
      const nx = o.nx || 4, nz = o.nz || 3, nl = o.nl || 3, s = 0.5;
      const Pl = K.body('sk_icepallet', { cnt: false }); P.b(Pl, 0, 0, 0, nx * s + 0.1, 0.12, nz * s + 0.1, 'wood', 0x8a7a62, [0.4, 0.12, 0.4]);
      const CORE = [0xeef8fc, 0xd6eef8, 0xc4e6f4, 0xf8fcfe, 0xb4dcf0], SHELL = [0x9ed4ee, 0xb6e0f4, 0x8cc8e6, 0xc8eaf8];
      const hs = [];   // 下の段の 高さ(上の段を のせるため)
      for (let l = 0; l < nl; l++) for (let i = 0; i < nx - l; i++) for (let j = 0; j < nz - (l > 1 ? 1 : 0); j++) {
        const I = K.body('sk_iceblock', { shatter: true, snd: 'glass_small' }), top = l === nl - 1 || i === nx - l - 1 || i === 0;
        const x = (i - (nx - l - 1) / 2) * s + (top ? (rnd() - 0.5) * 0.06 : 0), z = (j - (nz - (l > 1 ? 1 : 0) - 1) / 2) * s;
        const h = l === nl - 1 ? s * (0.72 + rnd() * 0.42) : s, y = 0.12 + l * s;
        const c = pick(CORE);
        P.b(I, x, y, z, s - 0.02, h * 0.55, s - 0.02, 'plastic', pick(SHELL), [0.25, h * 0.275, 0.25]);   // 下は 青みの 氷
        P.b(I, x, y + h * 0.55 - 0.004, z, s - 0.02, h * 0.45 + 0.004, s - 0.02, 'plastic', c, [0.25, h * 0.225, 0.25]);   // 上は 白っぽい 氷(むら)
        P.b(I, x + 0.06, y + 0.06, z + s / 2 - 0.004, s * 0.4, h * 0.5, 0.012, 'glass', 0xf4fcff, 1);   // 前の すける 光
        P.b(I, x - s / 2 + 0.03, y, z + s / 2 - 0.006, 0.03, h, 0.012, 'paint', 0xf8fcff, 1);   // 角の 白い すじ
        P.b(I, x, y + h - 0.004, z, s - 0.05, 0.022, s - 0.05, 'paint', rnd() < 0.5 ? 0xf6fbff : 0xe4f2fa, 1);   // 上の 霜
        if (rnd() < 0.45) P.b(I, x - 0.08 + rnd() * 0.16, y + 0.08 + rnd() * (h - 0.2), z + s / 2 - 0.004, 0.14, 0.03, 0.012, 'paint', 0xffffff, 1);   // 前の 白い ひび
      }
    },
    // 床に 落ちた 氷の かけら(低い 山・手前に 置く)
    sk_icePile(K, P, o) {
      const n = o.n || 7;
      for (let k = 0; k < n; k++) { const I = K.body('sk_iceshard', { shatter: true, snd: 'glass_small' }), w = 0.14 + rnd() * 0.16, h = 0.08 + rnd() * 0.14, a = k / n * Math.PI * 2, r = k ? 0.22 + rnd() * 0.14 : 0;
        P.b(I, Math.cos(a) * r, 0, Math.sin(a) * r, w, h, w * (0.7 + rnd() * 0.5), k % 3 ? 'glass' : 'marble', k % 3 ? pick([0xc4e8f8, 0xdcf3fc]) : 0xe4f4fb, 1); }
      const T = K.body('sk_iceshard', { shatter: true, snd: 'glass_small' }); P.b(T, 0, 0, 0, 0.24, 0.3, 0.2, 'marble', 0xd8eef8, 1); P.b(T, 0.02, 0.29, 0, 0.16, 0.014, 0.14, 'paint', 0xf6fbff, 1);
    },
    // 氷の 台車(銀の かご・中に 氷の ふくろ)
    sk_iceCart(K, P) {
      const C = K.body('sk_icecart', { snd: 'metal' });
      P.b(C, 0, 0.12, 0, 0.9, 0.04, 0.6, 'metal', 0xb8c0c8, [0.3, 0.04, 0.3]);
      for (const [x, z] of [[-0.42, -0.27], [0.42, -0.27], [-0.42, 0.27], [0.42, 0.27]]) { P.b(C, x, 0, z, 0.07, 0.12, 0.07, 'rubber', 0x1a1a1c, 1); P.b(C, x, 0.16, z, 0.03, 0.5, 0.03, 'chrome', 0xc8ccd0, [0.03, 0.25, 0.03]); }
      for (const z of [-0.29, 0.29]) P.b(C, 0, 0.62, z, 0.9, 0.03, 0.03, 'chrome', 0xc8ccd0, [0.3, 0.03, 0.03]);
      P.b(C, -0.45, 0.62, 0, 0.03, 0.4, 0.6, 'chrome', 0xc8ccd0, [0.03, 0.2, 0.3]);   // 取っ手
      for (let i = 0; i < 6; i++) { const B = K.body('sk_icebag', { snd: 'soft' }); P.b(B, -0.27 + (i % 3) * 0.27, 0.16 + Math.floor(i / 3) * 0.2, i < 3 ? -0.12 : 0.12, 0.26, 0.2, 0.26, 'plastic', i % 2 ? 0xe8f4fa : 0xd8ecf6, [0.13, 0.2, 0.13]); P.b(B, -0.27 + (i % 3) * 0.27, 0.24 + Math.floor(i / 3) * 0.2, (i < 3 ? -0.12 : 0.12) + 0.131, 0.14, 0.05, 0.006, 'paint', 0x3a7ac8, 1); }
    },
    // 壁の 温度計の 板(赤い 数字の 画面・青い わく)
    sk_thermo(K, P) {
      const T = K.body('sk_thermo', { stick: true, snd: 'plastic' });
      P.b(T, 0, 1.3, 0, 0.7, 0.5, 0.08, 'metal', 0x2a4a7a, [0.35, 0.25, 0.08]);
      P.b(T, 0, 1.42, 0.045, 0.56, 0.24, 0.012, 'screen', 0xff3a2a, [0.28, 0.24, 0.012]);
      for (let i = 0; i < 3; i++) P.b(T, -0.16 + i * 0.16, 1.36, 0.054, 0.1, 0.03, 0.006, 'paint', 0x1a0a0a, 1);
      P.b(T, 0, 1.34, 0.045, 0.6, 0.04, 0.012, 'led', 0x5ad0ff, 1);
    },
    // とびらの 前の すけた ビニールの のれん(細い帯)
    sk_curtain(K, P) {
      const C = K.body('sk_curtainbar', { stick: true, snd: 'metal' }); P.b(C, 0, 2.6, 0.1, 1.9, 0.08, 0.1, 'metal', 0x8a9096, [0.38, 0.08, 0.1]);
      for (let i = 0; i < 9; i++) { const S = K.body('sk_strip', { stick: true, snd: 'plastic' }); P.b(S, -0.84 + i * 0.21, 0.03, 0.14, 0.19, 2.6, 0.012, 'glass', i % 2 ? 0xd8eef8 : 0xc8e4f4, [0.19, 0.33, 0.012]); }
    },
    // 霜の ついた 管(壁の 上を 横に)
    sk_frostPipe(K, P, o) {
      const T = K.body('sk_frostpipe', { stick: true, snd: 'metal' }), L = o.len || 8;
      P.b(T, 0, 0, 0.12, L, 0.16, 0.16, 'metal', 0xb8c0c8, [0.5, 0.16, 0.16]);
      P.b(T, 0, 0.15, 0.12, L - 0.1, 0.04, 0.18, 'paint', 0xf0f8fc, [0.5, 0.04, 0.18]);
      for (let x = -L / 2 + 0.5; x < L / 2; x += 1.5) P.b(T, x, -0.04, 0.02, 0.06, 0.24, 0.2, 'metal', 0x6a7480, 1);
      const I = K.body('sk_icicle', { stick: true, shatter: true }); for (let i = 0; i < 14; i++) P.b(I, -L / 2 + 0.3 + i * (L - 0.6) / 13, -0.1 - (i % 3) * 0.05, 0.14, 0.04, 0.12 + (i % 3) * 0.05, 0.04, 'glass', 0xe0f4ff, 1);
    },
    // 冷凍機(壁かけの 大きな箱・ファン3つ・霜の つらら)
    sk_cooler(K, P, o) {
      const w = o.w || 3.0, C = K.body('sk_cooler', { stick: true, snd: 'metal', once: 'electric_big' }), y = o.cy || 3.6;
      P.b(C, 0, y, 0, w, 0.9, 0.7, 'metal', 0xd8dce0, [0.3, 0.3, 0.35]);
      for (let i = 0; i < 3; i++) { const x = -w / 3 + i * w / 3; P.b(C, x, y + 0.12, 0.35, 0.66, 0.66, 0.03, 'metal', 0x3a3e44, [0.22, 0.22, 0.03]); P.b(C, x, y + 0.37, 0.375, 0.6, 0.06, 0.02, 'metal', 0x8a9096, 1); P.b(C, x, y + 0.42, 0.375, 0.06, 0.06, 0.03, 'chrome', 0xc8ccd0, 1); }
      P.b(C, w / 2 - 0.2, y + 0.75, 0.355, 0.12, 0.06, 0.012, 'led', 0x5ad0ff, 1);
      const I = K.body('sk_icicle', { stick: true, shatter: true }); for (let i = 0; i < 9; i++) P.b(I, -w / 2 + 0.2 + i * (w - 0.4) / 8, y - 0.1 - (i % 3) * 0.06, 0.25, 0.05, 0.11 + (i % 3) * 0.06, 0.05, 'glass', 0xe0f4ff, 1);
    },
    // 冷凍の箱の山(白い箱・霜で 白っぽい)
    sk_frozen(K, P, o) {
      const B = K.body('sk_pallet'); pallet(K, P, B, 0, 0, 0, 1.1, 0.95);
      const nl = o.n || 3;
      for (let l = 0; l < nl; l++) for (const dx of [-0.27, 0.27]) for (const dz of [-0.23, 0.23]) { const X = K.body('sk_fbox', { snd: 'paper' }); P.b(X, dx, 0.1 + l * 0.4, dz, 0.52, 0.4, 0.44, 'paper', (l + (dx > 0 ? 1 : 0)) % 2 ? 0xe8eef2 : 0xd8e2ea, 1); if ((l + (dz > 0 ? 1 : 0)) % 2) P.b(X, dx, 0.1 + l * 0.4 + 0.15, dz + 0.214, 0.3, 0.08, 0.012, 'paper', 0x3a7ac8, 1); }
    },
    // 冷凍庫の 重い とびら(壁に つく・銀の板・取っ手)
    sk_freezerDoor(K, P) {
      const D = K.body('sk_fdoor', { stick: true, snd: 'metal' });
      P.b(D, 0, 0, 0, 1.8, 2.6, 0.12, 'metal', 0xc8ccd0, [0.3, 0.33, 0.12]);
      P.b(D, 0.65, 1.0, 0.08, 0.06, 0.6, 0.06, 'chrome', 0xe0e4e8, 1); P.b(D, 0, 2.3, 0.07, 1.0, 0.1, 0.02, 'paint', 0x3a7ac8, 1);
      for (const x of [-0.85, 0.85]) P.b(D, x, 0, 0.07, 0.1, 2.6, 0.04, 'rubber', 0x2a2c30, [0.1, 0.33, 0.04]);
    },
    // 天井クレーン(黄色い柱4本・横のはり・大きい はり・つりあげた 鉄のコイル)。柱を壊すと全部落ちる
    sk_crane(K, P, o) {
      const L = o.len || 6.0, W = o.w || 4.0, H = o.h || 4.5, Y = 0xe8b81a;
      const C = K.body('sk_crane', { snd: 'metal', landSnd: 'heavy_land' });
      for (const x of [-W / 2, W / 2]) for (const z of [-L / 2, L / 2]) { P.b(C, x, 0, z, 0.34, H, 0.34, 'metal', Y, [0.34, H / 6, 0.34]); P.b(C, x, 0, z, 0.6, 0.08, 0.6, 'metal', 0x3a3c40, [0.3, 0.08, 0.3]); }
      for (const z of [-L / 2, L / 2]) { P.b(C, 0, H, z, W + 0.4, 0.4, 0.4, 'metal', Y, [0.4, 0.4, 0.4]); for (let i = 0; i < 5; i++) P.b(C, -W / 2 + 0.4 + i * (W - 0.8) / 4, H - 0.08, z + 0.21, 0.24, 0.1, 0.02, 'paint', i % 2 ? 0x1a1a1a : Y, 1); }
      P.b(C, 0.3, H + 0.4, 0, 0.5, 0.5, L + 0.4, 'metal', 0xd8a414, [0.5, 0.5, 0.45]);   // 大きい はり(奥へ)
      for (let i = 0; i < 6; i++) P.b(C, 0.56, H + 0.5, -L / 2 + 0.5 + i * (L - 1) / 5, 0.02, 0.3, 0.3, 'paint', i % 2 ? 0x1a1a1a : 0xf0f0f0, 1);
      P.b(C, 0.3, H - 0.1, 0.4, 0.7, 0.5, 0.8, 'metal', 0x3a3c40, [0.35, 0.25, 0.4]);   // 巻き上げ機
      P.b(C, 0.6, H, 0.4, 0.1, 0.2, 0.3, 'led', 0xff7a2a, 1);
      for (const dz of [0.2, 0.6]) P.b(C, 0.3, 2.45, dz, 0.03, H - 2.4, 0.03, 'metal', 0x1a1a1a, [0.03, 0.4, 0.03]);   // ワイヤー
      P.b(C, 0.3, 2.3, 0.4, 0.5, 0.18, 0.6, 'metal', 0xe8b81a, [0.25, 0.18, 0.3]);   // フック
      const K2 = K.body('sk_coil', { stick: true, snd: 'metal', landSnd: 'heavy_land' }), r = 0.7, cy = 2.3 - r - 0.02;
      for (let i = 0; i < 8; i++) { const t = -1 + (i + 0.5) * 2 / 8, hw = r * Math.sqrt(1 - t * t) * 1.04; P.b(K2, 0.3, cy - r + i * 2 * r / 8, 0.4, 1.1, 2 * r / 8 + 0.002, 2 * hw, 'chrome', i % 2 ? 0xa8b0b8 : 0x98a0a8, [0.37, 2 * r / 8 + 0.002, Math.min(0.4, 2 * hw)]); }
      P.b(K2, 0.3, cy + r - 0.01, 0.4, 0.12, 0.05, 0.12, 'metal', 0x3a3c40, 1);
    },
    // ベルトコンベヤー(脚・黒いベルト・ローラー・上に 箱)。長さ len(x)
    sk_conveyor(K, P, o) {
      const L = o.len || 4.0, C = K.body('sk_conveyor', { snd: 'metal' });
      for (let i = 0; i <= Math.round(L / 1.2); i++) { const x = -L / 2 + 0.1 + i * (L - 0.2) / Math.round(L / 1.2); for (const z of [-0.32, 0.32]) P.b(C, x, 0, z, 0.08, 0.72, 0.08, 'metal', 0x6a7480, [0.08, 0.24, 0.08]); }
      for (const z of [-0.36, 0.36]) P.b(C, 0, 0.72, z, L, 0.14, 0.06, 'metal', 0x3a6ab8, [0.4, 0.14, 0.06]);
      P.b(C, 0, 0.74, 0, L, 0.1, 0.66, 'rubber', 0x1e1f22, [0.4, 0.1, 0.33]);
      for (let i = 0; i < 6; i++) { const X = K.body('sk_cbox', { snd: 'paper' }), w = 0.36 + (i % 3) * 0.08; P.b(X, -L / 2 + 0.4 + i * (L - 0.8) / 5, 0.84, 0, w, 0.28 + (i % 2) * 0.1, 0.4, 'paper', pick(KRAFT), [w / 2, 0.19, 0.2]); P.b(X, -L / 2 + 0.4 + i * (L - 0.8) / 5, 0.84 + 0.1, 0.205, w * 0.6, 0.06, 0.012, 'paper', 0xf0f0e8, 1); }
    },
    // 段ボールの 大きな山(ピラミッド。下の段を こわすと 上が 崩れる)
    sk_boxMountain(K, P, o) {
      const n = o.n || 5, s = 0.55;
      for (let l = 0; l < n; l++) for (let i = 0; i < n - l; i++) for (let j = 0; j < 3; j++) {
        const X = K.body('sk_mbox', { snd: 'paper' }), x = (i - (n - l - 1) / 2) * s, z = (j - 1) * s;
        P.b(X, x, l * 0.5, z, s - 0.02, 0.5, s - 0.02, 'paper', pick(KRAFT), [0.27, 0.25, 0.27]);
        if ((i + l + j) % 3 === 0) P.b(X, x, l * 0.5 + 0.2, z + s / 2 - 0.016, 0.22, 0.08, 0.008, 'paper', pick([0x2a4a8a, 0xc83a2a, 0x3a3a3a]), 1);
      }
    },
    // 黄色と黒の 車止め(床に立つ)
    sk_bollard(K, P) {
      const B = K.body('sk_bollard', { snd: 'metal' });
      for (let i = 0; i < 4; i++) P.b(B, 0, i * 0.22, 0, 0.18, 0.22, 0.18, 'metal', i % 2 ? 0x1a1a1a : 0xe8b81a, [0.18, 0.22, 0.18]);
    },
  },
  areas: [
    // ---- エリア1: 通路の手前 ----
    { time: 29,
      goal: { text: '倉庫を こわせ', target: 'フォークリフト' },
      room: { x0: -3.2, x1: 3.2, zf: 0.5, zb: -7.8, h: 5.5, wall: 0x8a8e94, wallMat: 'metal', baseColor: 0x3a3c40, skip: ['B'],
        floor: { mat: 'concrete', colors: [0x8a8884, 0x84827e], tile: 1.0 },
        pillarX: [-2.075, 2.075], pillarZ: [-5.0], pillarMat: 'metal', pillarColor: 0x5a6a7a, pillarSize: 0.42,
        beamColor: 0x6a7480, ceilColor: 0x9aa0a6, ceilMat: 'metal', lamps: 'none' },
      items: [
        ['sk_lines', 0, 0, 0, { free: true }],
        ['sk_rackBay', -2.075, -3.62, 1, { w: 2.3 }], ['sk_rackBay', -2.075, -6.38, 1, { w: 2.3 }],
        ['sk_rackBay', 2.075, -3.62, 3, { w: 2.3 }], ['sk_rackBay', 2.075, -6.38, 3, { w: 2.3 }],
        ['sk_forklift', 0.15, -6.3, 0, { lift: 1.8, target: 0.4 }],
        ['sk_wallbits', 0, -7.8, 0, { w: 6.2, free: true }],
        ['sk_drum', -1.0, -2.5, 0, { c: 0x2a5aa8 }], ['sk_drum', -0.38, -2.75, 0, { c: 0xc83a2a }], ['sk_drum', -0.95, -3.15, 0, { c: 0x2a5aa8 }],
        ['sk_drum', -1.0, -2.5, 0, { y: 0.88, c: 0xe8b81a }],
        ['sk_palletStack', 1.55, -2.2, 0, { n: 4 }],   // 右の はしへ・低く
        ['sk_floorLoad', 0.95, -3.95, 0, { h: 1.2, kind: 0 }],
        ['sk_lamp', 0, -2.8, 0, { top: 5.4, len: 1.0, free: true }], ['sk_lamp', -1.0, -5.8, 0, { top: 5.4, len: 0.6, free: true }],
      ] },
    // ---- エリア2: 通路の奥(まっすぐ前へ) ----
    { time: 31, camera: { pos: [0, 1.7, -6.4], look: [0, 1.9, -17] }, moveTime: 1.8,
      spot: { pos: [0, 5.2, -9.0], target: [0, 0.5, -15.0], power: 70 },
      hint: '通路の奥だ! コンテナを こわせ',
      goal: { text: '通路の奥を こわせ', target: 'コンテナ' },
      wall: { x: 0, z: -7.95, w: 6.4, h: 5.75, color: 0x7a8088, mat: 'metal' },
      room: { x0: -3.2, x1: 3.2, zf: -7.8, zb: -17.5, h: 5.5, wall: 0x8a8e94, wallMat: 'metal', baseColor: 0x3a3c40, skip: ['R'],
        windowsB: [[-2.75, -0.6]], winY: [2.9, 5.0], glass: 0xffd8a8,
        floor: { mat: 'concrete', colors: [0x8a8884, 0x84827e], tile: 1.0 },
        pillarX: [-2.075, 2.075], pillarZ: [-13.15], pillarMat: 'metal', pillarColor: 0x5a6a7a, pillarSize: 0.42,
        beamColor: 0x6a7480, ceilColor: 0x9aa0a6, ceilMat: 'metal', lamps: 'none' },
      items: [
        ['sk_rackBay', -2.075, -9.4, 1, { w: 2.4 }], ['sk_rackBay', -2.075, -11.85, 1, { w: 2.1 }],
        ['sk_rackBay', 2.075, -9.4, 3, { w: 2.4 }], ['sk_rackBay', 2.075, -11.85, 3, { w: 2.1 }],
        ['sk_container', -0.15, -16.25, 0, { w: 6.0, c: 0x9a3a2a, target: 0.15 }],
        ['sk_container', 0.65, -16.25, 0, { y: 2.55, w: 5.0, h: 2.45, c: 0x2a5a8a, target: 0.15 }],
        // 床の荷物: 下のパレットは 荷物の かげで 弾が とどきにくいので 数えない(壊せるのは そのまま)
        ['sk_floorLoad', -0.85, -13.6, 0, { h: 1.3, kind: 3, free: true }], ['sk_floorLoad', 0.6, -13.9, 0, { h: 1.0, kind: 2, free: true }],
        ['sk_floorLoad', 0.75, -10.6, 0, { h: 1.2, kind: 0, free: true }],
        ['sk_drum', -0.7, -11.2, 0, { c: 0x3a8a3a }], ['sk_drum', -0.2, -11.5, 0, { c: 0x3a8a3a }],
        ['sk_lamp', 0, -9.6, 0, { top: 5.4, len: 1.0, free: true }], ['sk_lamp', 0, -14.1, 0, { top: 5.4, len: 0.7, free: true }],
      ] },
    // ---- エリア3: 荷さばき場(右を向く) ----
    { time: 17, camera: { pos: [1.0, 1.75, -12.25], look: [13, 1.5, -12.45] }, moveTime: 2.0,
      spot: { pos: [4.0, 5.0, -12.65], target: [9.0, 0.8, -12.65], power: 70 },
      hint: '荷さばき場だ! トラックを こわせ',
      goal: { text: '荷さばき場を こわせ', target: 'トラック' },
      wall: { x: 3.35, z: -12.65, rot: 1, w: 9.7, h: 5.75, color: 0x7a8088, mat: 'metal' },
      room: { x0: 3.2, x1: 13.5, zf: -7.8, zb: -17.5, h: 5.5, wall: 0x9a9ea4, wallMat: 'metal', baseColor: 0x3a3c40, skip: ['L', 'B'], front: true,
        windowsF: [[6, 12]], winY: [3.4, 5.0], glass: 0xffd8a8,
        floor: { mat: 'concrete', colors: [0x8e8c86, 0x88867f], tile: 1.0 },
        pillarX: [5.8, 9.8], pillarZ: [-8.3, -17.0], pillarMat: 'metal', pillarColor: 0x5a6a7a, pillarSize: 0.42, beamColor: 0x6a7480, ceilColor: 0x9aa0a6, ceilMat: 'metal', lamps: 'none' },
      items: [
        ['sk_shutter', 13.5, -12.65, 3, { w: 3.6, h: 4.0, free: true }],
        ['sk_truck', 9.95, -12.65, 3, { len: 6.6, target: 0.2 }],
        ['sk_floorLoad', 6.0, -10.7, 0, { h: 1.3, kind: 3 }], ['sk_floorLoad', 6.0, -14.6, 0, { h: 1.2, kind: 0 }],
        ['sk_jack', 4.8, -12.0, 3],
        // 数える小物を足す(すぐ終わらないように): ドラム缶3つ(1つは上に重ねる)・車止め2本
        ['sk_drum', 4.95, -13.3, 0, { c: 0x2a5aa8 }], ['sk_drum', 4.95, -13.3, 0, { y: 0.88, c: 0xe8b81a }], ['sk_drum', 5.55, -13.7, 0, { c: 0xc83a2a }],
        ['sk_bollard', 6.3, -11.3, 0], ['sk_bollard', 6.25, -12.8, 0],
        ['sk_palletStack', 5.0, -11.2, 0, { n: 4 }], ['sk_floorLoad', 8.0, -10.85, 0, { h: 1.4, kind: 1 }],
        // 採点11回目: 速い人で 2.8秒だったので 数える物を 3つ足す(重ねたドラム缶・車止め・ドラム缶)
        ['sk_drum', 5.55, -13.7, 0, { y: 0.88, c: 0x3a8a3a }], ['sk_bollard', 6.3, -12.05, 0], ['sk_drum', 5.85, -11.0, 0, { c: 0xe8b81a }],
        ['sk_palletStack', 5.6, -16.4, 0, { n: 6, free: true }], ['sk_desk', 5.0, -8.5, 2, { free: true }],
        ['sk_lamp', 8.0, -12.65, 0, { top: 5.4, len: 0.6, free: true }], ['sk_lamp', 11.5, -11.1, 0, { top: 5.4, len: 0.6, free: true }],
      ] },
    // ---- エリア4: 冷凍倉庫(荷さばき場の 奥の壁の向こう)----
    { time: 17, camera: { pos: [8.0, 1.75, -16.2], look: [8.0, 1.5, -25.5] }, moveTime: 1.9,
      spot: { pos: [7.4, 3.5, -18.0], target: [8.0, 0.9, -22.0], power: 90,
        points: [{ pos: [8.0, 3.2, -19.2], color: '#dff2ff', power: 14, distance: 10 }] },
      hint: '冷凍倉庫だ! 氷の山と 冷凍機を こわせ',
      goal: { text: '冷凍倉庫を こわせ', target: '氷の山と冷凍機' },
      wall: { x: 8.35, z: -17.65, w: 10.3, h: 5.75, color: 0x7a8088, mat: 'metal' },
      room: { x0: 3.2, x1: 13.5, zf: -17.5, zb: -25.5, h: 5.5, wall: 0xdce4ea, wallMat: 'metal', baseColor: 0x6a7480, skip: ['L'],
        floor: { mat: 'concrete', colors: [0xc8d2da, 0xbcc6ce], tile: 1.0 },
        pillarX: [5.6, 10.4], pillarZ: [-18.2, -24.8], pillarMat: 'metal', pillarColor: 0x8aa0b4, pillarSize: 0.42,
        beamColor: 0x8a9aaa, ceilColor: 0xd8e0e6, ceilMat: 'metal', lamps: 'none' },
      items: [
        ['sk_ice', 8.0, -21.6, 0, { nx: 4, nz: 3, nl: 3, target: 0.3 }],
        ['sk_cooler', 8.0, -25.16, 0, { w: 3.2, cy: 3.4, target: 0.3 }],
        ['sk_freezerDoor', 5.9, -25.46, 0, { free: true }],
        ['sk_rackBay', 4.2, -21.5, 1, { w: 2.4, free: true }], ['sk_rackBay', 11.8, -21.5, 3, { w: 2.4, free: true }],
        ['sk_frozen', 6.2, -19.4, 0, { n: 3 }], ['sk_frozen', 9.8, -19.2, 0, { n: 2 }],
        ['sk_frozen', 6.1, -23.6, 0, { n: 3 }], ['sk_frozen', 10.0, -23.8, 0, { n: 3 }],
        ['sk_drum', 9.6, -22.2, 0, { c: 0xd8e2ea }], ['sk_drum', 10.2, -22.0, 0, { c: 0x2a5aa8 }],
        ['sk_lamp', 8.0, -19.3, 0, { top: 5.4, len: 0.8, free: true }], ['sk_lamp', 8.0, -23.8, 0, { top: 5.4, len: 0.8, free: true }],
        // 手前の 氷の かけら・氷の 台車・壁の 温度計・とびらの のれん・霜の 管
        ['sk_icePile', 7.3, -19.3, 0, { n: 7 }], ['sk_icePile', 8.7, -19.25, 0, { n: 6 }], ['sk_icePile', 8.0, -18.85, 0, { n: 5 }],   // 画面の下に 入るように 少し奥へ
        ['sk_iceCart', 6.05, -21.5, 1], ['sk_drum', 7.15, -20.15, 0, { c: 0xd8e2ea }], ['sk_frozen', 9.0, -20.3, 0, { n: 2 }], ['sk_iceCart', 7.95, -20.2, 0],
        ['sk_thermo', 10.9, -25.46, 0], ['sk_curtain', 5.9, -25.46, 0, { free: true }],
        ['sk_frostPipe', 8.35, -25.42, 0, { len: 9.6, y: 4.6, free: true }],
      ] },
    // ---- エリア5: 仕分け場(左の壁の向こう・さいご)----
    { time: 25, camera: { pos: [6.6, 1.75, -21.65], look: [-3.2, 2.0, -21.65] }, moveTime: 2.0,
      spot: { pos: [1.5, 5.0, -21.65], target: [-1.0, 0.5, -21.65], power: 75,
        points: [{ pos: [0.0, 4.4, -21.65], color: '#ffe8c8', power: 12, distance: 11 }] },
      hint: '仕分け場だ! クレーンと 箱の山を こわせ',
      goal: { text: '仕分け場を こわせ', target: 'クレーンと箱の山' },
      wall: { x: 3.05, z: -21.5, rot: 1, w: 8.0, h: 5.75, color: 0x7a8088, mat: 'metal' },
      room: { x0: -3.2, x1: 3.2, zf: -17.8, zb: -25.5, h: 5.5, wall: 0x8a8e94, wallMat: 'metal', baseColor: 0x3a3c40, skip: ['R'],
        windowsL: [[-24.8, -18.6]], winY: [3.4, 5.0], glass: 0xffd8a8,
        floor: { mat: 'concrete', colors: [0x8a8884, 0x84827e], tile: 1.0 },
        pillarX: [-2.6, 2.6], pillarZ: [-18.3, -25.0], pillarMat: 'metal', pillarColor: 0x5a6a7a, pillarSize: 0.42,
        beamColor: 0x6a7480, ceilColor: 0x9aa0a6, ceilMat: 'metal', lamps: 'none' },
      items: [
        ['sk_crane', -0.6, -21.65, 0, { len: 5.6, w: 3.6, h: 4.3, target: 0.25 }],
        ['sk_boxMountain', -1.9, -21.65, 1, { n: 5, target: 0.3 }],
        ['sk_conveyor', 1.0, -19.5, 0, { len: 3.6 }], ['sk_conveyor', 1.0, -23.8, 0, { len: 3.6 }],
        ['sk_bollard', 2.4, -20.6, 0], ['sk_bollard', 2.4, -22.7, 0],
        ['sk_drum', 0.6, -21.0, 0, { c: 0xc83a2a }], ['sk_drum', 0.9, -22.3, 0, { c: 0x2a5aa8 }],
        // 数える小物を足す: 低いパレットの山・ドラム缶2つ
        ['sk_palletStack', 1.85, -21.65, 0, { n: 3 }], ['sk_drum', 1.5, -20.3, 0, { c: 0xe8b81a }], ['sk_drum', 1.6, -23.0, 0, { c: 0x3a8a3a }],
        ['sk_lamp', 0.0, -19.6, 0, { top: 5.4, len: 0.6, free: true }], ['sk_lamp', 0.0, -24.1, 0, { top: 5.4, len: 0.6, free: true }],
      ] },
  ],
};
