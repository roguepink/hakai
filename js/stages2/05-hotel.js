// 5面「ホテル」(v2・エリア制)。夜。人・生き物・ブランドは なし。
//   エリア1 ロビー: 大理石の床と柱、まん中に 大きなシャンデリアと噴水の台(▼)。つきあたりは ガラスの入口と回転ドア。
//   エリア2 宴会場(左を向く): 丸いテーブル、ウエディングケーキ(▼)、シャンパンのグラスの塔(▼・細かく割れる)、ステージ。
//   エリア3 ホテルのバー(さらに右を向く): 光るボトルの塔(▼)、黒い大理石のカウンター、グランドピアノ、夜景の窓。
//   エリア4 屋内プール(左を向く): ウォータースライダー(▼)、飛びこみ台(▼)、床より高いプール、寝いす・パラソル・ヤシ。
//   エリア5 スイートルーム(まっすぐ奥へ・さいご): 天蓋つきの大きいベッド(▼)、大理石のバスタブ(▼)、鏡の化粧台、シャンデリア。
//   カメラに映らない物・飾りは { free: true }(こわせるが「のこり○個」に数えない)
//   大理石の柱4本を壊すと 天井とシャンデリアが落ちる。人・生き物・ブランドは なし。
//   物の名前はほかの面とぶつからないように 頭に ht_ をつける(props は全部の面で共通の箱に入るため)
let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const GOLD = 0xd4a640, CREAM = 0xe6dccb, DARKWOOD = 0x3a2418;

// 丸っぽい台(まん中の四角 + 4方の張り出しで 八角形に見せる。重ならないように組む)。r = 半径、y0 = 下、h = 高さ
function round(K, P, B, cx, y0, cz, r, h, mat, col, cell) {
  const c = cell || [0.3, Math.min(0.3, h), 0.3], q = r * 0.7, t = r - q;
  P.b(B, cx, y0, cz, q * 2, h, q * 2, mat, col, c);
  for (const s of [-1, 1]) {
    P.b(B, cx + s * (q + t / 2), y0, cz, t, h, r * 1.2, mat, col, c);
    P.b(B, cx, y0, cz + s * (q + t / 2), r * 1.2, h, t, mat, col, c);
  }
}
// 丸い ふち(中が空いた輪)。t = 厚さ
function ring(K, P, B, cx, y0, cz, r, h, t, mat, col, cell) {
  for (const s of [-1, 1]) {
    P.b(B, cx + s * (r - t / 2), y0, cz, t, h, r, mat, col, cell);
    P.b(B, cx, y0, cz + s * (r - t / 2), r, h, t, mat, col, cell);
    for (const u of [-1, 1]) P.b(B, cx + s * r * 0.67, y0, cz + u * r * 0.67, r * 0.34, h, r * 0.34, mat, col, cell);
  }
}

// 本物らしい丸(ろくろの形)。1枚の輪切り = 奥行き方向に 3本の帯(まん中が広い)で 八角形に近い円にする。
//   帯は 1つのかたまり(こまかい升目にしない = レゴのような でこぼこにしない。
//   かたまりを少なくして、つぼ1つが 倒れても「くずれた!」にならない数 = 25 より少なくする)
function disk(K, P, B, cx, y0, cz, r, h, mat, col) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, [w > 0.8 ? w / 2 : w, h, bw * r + 0.002]);
  }
}
// 下から [半径, 高さ] を積んで 回したような形(つぼ・木の丸)。返り値 = いちばん上の高さ
function lathe(K, P, B, cx, y0, cz, prof, mat, col) {
  let y = y0;
  for (const [r, h, c] of prof) { disk(K, P, B, cx, y, cz, r, h, mat, c || col); y += h; }
  return y;
}
// 球を うすい輪切りで(r = 半径、n = 枚数)
// いすなどを 向きを変えて置く(face = いすの前が向く方向 '+z' '-z' '+x' '-x')。(x,z) は いすの中の座標
function rb(P, B, face, cx, cz, x, y, z, w, h, d, mat, col) {
  let X = x, Z = z, W = w, D = d;
  if (face === '-z') { X = -x; Z = -z; } else if (face === '+x') { X = z; Z = -x; W = d; D = w; } else if (face === '-x') { X = -z; Z = x; W = d; D = w; }
  P.b(B, cx + X, y, cz + Z, W, h, D, mat, col, 1);
}
function sphere(r, n, c) { const a = []; for (let i = 0; i < n; i++) { const t = -1 + (i + 0.5) * 2 / n; a.push([r * Math.sqrt(1 - t * t) * 1.02, 2 * r / n, c]); } return a; }

export default {
  id: 'v2-hotel', no: 5,
  title: 'ホテル', sub: 'ロビー → 宴会場 → バー → プール → スイート',
  color: '#7a6a3a', hp: 1.24, backdrop: 'night', starTime: 15,
  camera: { pos: [0, 1.66, 0.2], look: [0, 2.5, -12] },
  light: { sky: '#ffe2b8', ground: '#5a4636', skyPower: 0.5, sunPower: 0.0, bg: '#06070c',
    points: [{ pos: [0, 3.1, -7.3], color: '#ffd098', power: 11, distance: 11 }, { pos: [0, 3.0, -2.8], color: '#ffe0b0', power: 5, distance: 8 }] },
  spot: { pos: [0, 4.6, -3.5], target: [0, 0.6, -8.5], power: 60, angle: 1.0 },
  blast: 0.62,
  bgm: { tempo: 84, key: 'Eb', mood: 'elegant' },
  props: {
    // 床の赤いじゅうたん(割合に数えない)と 柱の金の飾り(台と頭)
    ht_floor(K, P, o) {
      const R = K.body('ht_runner');   // じゅうたん(物なので 割合に数える)
      P.b(R, 0, 0, -6.2, 1.6, 0.012, 12.6, 'carpet', 0x7a1a22, [0.8, 0.012, 0.9]);
      for (const x of [-0.82, 0.82]) P.b(R, x, 0, -6.2, 0.06, 0.014, 12.6, 'carpet', 0xc89a3a, [0.06, 0.014, 0.9]);
      for (const px of o.px) for (const pz of o.pz) {
        const T = K.body('ht_pillartrim', { stick: true });
        P.b(T, px, 0, pz, 0.8, 0.3, 0.8, 'marble', 0x3a3230, [0.27, 0.3, 0.27]);
        P.b(T, px, 0.3, pz, 0.72, 0.06, 0.72, 'gold', GOLD, [0.24, 0.06, 0.24]);
        P.b(T, px, o.top - 0.5, pz, 0.74, 0.08, 0.74, 'gold', GOLD, [0.25, 0.08, 0.25]);
        P.b(T, px, o.top - 0.42, pz, 0.84, 0.42, 0.84, 'marble', 0xf0e8d8, [0.28, 0.21, 0.28]);
      }
    },
    // 大きなシャンデリア(天井の小梁から 3本の太い金のくさりで つるす)。top = 小梁の下の高さ
    //   くさりは 横に 0.6m 以上はなして立てる(1発で切れるのは 1〜2本)。3本とも切れて はじめて落ちる
    //   外の2本は いちばん下の大きな輪に、まん中の1本は 上の金具に つながる
    ht_chandelier(K, P, o) {
      const C = K.body('ht_chandelier', { stick: true, lamp: true, landSnd: 'chandelier', snd: 'glass_small' }), top = o.top;
      const ch = o.chain || 0.55, rs = o.rings || [1.3, 1.0, 0.7, 0.4], L = rs.length * 0.3 + 0.1;
      const y0 = top - ch;   // ここから下が本体
      const yb = y0 - L + 0.15;   // いちばん下の輪(いちばん大きい)の高さ
      // くさり: 小梁の下(z=0 の線の上)に 3本。いちばん下の大きな輪の 横の腕に つながる
      const cx = Math.max(0.6, rs[0] - 0.12);
      for (const x of [-cx, 0, cx]) {
        const ya = x ? yb + 0.05 : y0;   // まん中の くさりは 上の金具(ハブ)から
        P.b(C, x, top - 0.06, 0, 0.18, 0.06, 0.18, 'gold', GOLD, 1);                               // 天井の受け金具
        P.b(C, x, ya, 0, 0.09, top - 0.06 - ya, 0.09, 'gold', 0xb88a30, [0.09, 0.3, 0.09]);   // 太いくさり
        for (let y = ya + 0.25; y < top - 0.2; y += 0.3) P.b(C, x, y, 0, 0.13, 0.05, 0.13, 'gold', GOLD, 1);   // くさりの輪(ふし)
      }
      P.b(C, 0, y0 - L, 0, 0.16, L, 0.16, 'gold', GOLD, [0.16, 0.26, 0.16]);   // まん中の柱
      //   輪どうしを つなぐ 縦の金の棒 4本(まん中の柱を 撃っても 輪が ばらばらに 外れない。くさりを ぜんぶ 切ると 丸ごと 落ちる)
      const rr = Math.min(0.26, rs[rs.length - 1] - 0.04);
      for (const [x, z] of [[rr, 0], [-rr, 0], [0, rr], [0, -rr]]) P.b(C, x, yb, z, 0.035, y0 - 0.2 - yb, 0.035, 'gold', 0xb88a30, [0.035, 0.3, 0.035]);
      P.b(C, 0, y0 - 0.2, 0, 0.5, 0.2, 0.5, 'gold', GOLD, [0.25, 0.2, 0.25]);
      P.b(C, 0, y0 - L - 0.2, 0, 0.3, 0.2, 0.3, 'glass', 0xf4f8ff, 1);
      // 輪(大きい順に下から)。輪 = 四角の わく + 十字の腕。上にろうそくの明かり、下に ガラスのしずく
      for (let k = 0; k < rs.length; k++) {
        const r = rs[k], y = yb + k * 0.3;
        P.b(C, 0, y, 0, r * 2, 0.05, 0.05, 'gold', GOLD, [0.3, 0.05, 0.05]);
        P.b(C, 0, y, 0, 0.05, 0.05, r * 2, 'gold', GOLD, [0.05, 0.05, 0.3]);
        for (const s of [-1, 1]) {
          P.b(C, 0, y, s * r, r * 1.42, 0.05, 0.05, 'gold', GOLD, [0.3, 0.05, 0.05]);
          P.b(C, s * r, y, 0, 0.05, 0.05, r * 1.42, 'gold', GOLD, [0.05, 0.05, 0.3]);
        }
        const n = Math.round(r * 12);
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, ax = Math.abs(x) > Math.abs(z);
          const px = ax ? Math.sign(x) * r : Math.max(-r * 0.71, Math.min(r * 0.71, x)), pz = ax ? Math.max(-r * 0.71, Math.min(r * 0.71, z)) : Math.sign(z) * r;
          if (Math.abs(pz) < 0.08 && Math.abs(Math.abs(px) - cx) < 0.1) continue;   // くさりの所はあける
          P.b(C, px, y + 0.05, pz, 0.05, 0.05, 0.05, 'gold', GOLD, 1);
          P.b(C, px, y + 0.1, pz, 0.045, 0.12, 0.045, 'lamp', 0xfff0c8, 1);
          P.b(C, px, y - 0.16, pz, 0.035, 0.16, 0.035, 'glass', 0xf0f6ff, 1);
        }
      }
    },
    // 噴水の台(3段の丸い台・まん中に大きな花びん)
    ht_fountain(K, P) {
      const F = K.body('ht_fountain', { snd: 'marble_crack' });
      round(K, P, F, 0, 0, 0, 1.35, 0.12, 'marble', 0x2a2624, [0.45, 0.12, 0.45]);
      ring(K, P, F, 0, 0.12, 0, 1.25, 0.5, 0.2, 'marble', 0xf0e8da, [0.3, 0.25, 0.2]);
      ring(K, P, F, 0, 0.62, 0, 1.3, 0.06, 0.3, 'marble', 0xe0d4c0, [0.3, 0.06, 0.3]);
      const W = K.body('ht_water', { shatter: true });
      round(K, P, W, 0, 0.12, 0, 1.0, 0.36, 'glass', 0x5aa0c8, 9);
      round(K, P, F, 0, 0.12, 0, 0.3, 1.06, 'marble', 0xe6dccb, [0.21, 0.35, 0.21]);   // まん中の柱(水の中を通って 下の台に立つ)
      round(K, P, F, 0, 1.18, 0, 0.72, 0.12, 'marble', 0xf0e8da, [0.3, 0.12, 0.3]);       // 上の水ばち(柱の上に乗る)
      ring(K, P, F, 0, 1.3, 0, 0.72, 0.06, 0.16, 'marble', 0xf0e8da, [0.24, 0.06, 0.16]);
      ring(K, P, F, 0, 1.36, 0, 0.72, 0.03, 0.16, 'gold', GOLD, [0.3, 0.03, 0.16]);
      const W2 = K.body('ht_water', { shatter: true }); round(K, P, W2, 0, 1.3, 0, 0.56, 0.05, 'glass', 0x5aa0c8, 9);
      // 大きな花びん(陶器)と 抽象的な花(色の玉)
      const V = K.body('ht_vase', { snd: 'ceramic_break' });
      lathe(K, P, V, 0, 1.3, 0, [[0.22, 0.12], [0.31, 0.22, GOLD], [0.3, 0.2], [0.18, 0.18], [0.24, 0.05, GOLD]], 'ceramic', 0x1f3a5a);
      // 抽象的な花のかたまり(白とピンクの 丸い山)
      const S = K.body('ht_flower');
      lathe(K, P, S, 0, 2.07, 0, [[0.3, 0.12, 0xf4c0d0], [0.34, 0.14, 0xf0e8f0], [0.22, 0.12, 0xe85a8a]], 'fabric', 0xf0e8f0);
    },
    // 回転ドア(ガラスの丸い囲い・4枚の羽・上のかさ)
    ht_revolving(K, P) {
      const D = K.body('ht_revolving');
      round(K, P, D, 0, 0, 0, 1.15, 0.06, 'chrome', 0xc8cacc, [0.3, 0.06, 0.3]);
      round(K, P, D, 0, 2.5, 0, 1.2, 0.3, 'gold', 0xb8923a, [0.3, 0.3, 0.3]);
      P.b(D, 0, 0.06, 0, 0.1, 2.44, 0.1, 'chrome', 0xd8dadc, [0.1, 0.3, 0.1]);
      for (const s of [-1, 1]) {
        const G1 = K.body('ht_doorwing', { shatter: true, stick: true }); P.b(G1, s * 0.55, 0.06, 0, 1.0, 2.44, 0.03, 'glass', 0xd0e4ee, [0.2, 0.2, 0.2]);
        const G2 = K.body('ht_doorwing', { shatter: true, stick: true }); P.b(G2, 0, 0.06, s * 0.55, 0.03, 2.44, 1.0, 'glass', 0xd0e4ee, [0.2, 0.2, 0.2]);
        // まわりの囲い(左右の曲がったガラスを 3枚ずつで)
        for (const [dz, w] of [[-0.75, 0.5], [0, 0.8], [0.75, 0.5]]) {
          const G = K.body('ht_drum', { shatter: true, stick: true });
          P.b(G, s * (Math.abs(dz) > 0.1 ? 0.95 : 1.12), 0.06, dz, 0.04, 2.44, w, 'glass', 0xc0d8e6, [0.2, 0.2, 0.2]);
        }
        P.b(D, s * 1.14, 0.06, 0, 0.06, 2.44, 0.06, 'gold', 0xb8923a, [0.06, 0.3, 0.06]);
      }
    },
    // 受付のカウンター(前 = +z が お客さん側)。うしろに 木の壁と かぎの棚
    ht_reception(K, P, o) {
      const w = o.w || 2.6, C = K.body('ht_reception');
      P.b(C, 0, 0, 0, w, 0.12, 0.7, 'marble', 0x2a2624, [0.3, 0.12, 0.35]);
      P.b(C, 0, 0.12, 0, w, 0.95, 0.7, 'marble', 0xece4d6, [0.2, 0.19, 0.23]);
      P.b(C, 0, 0.55, 0.36, w, 0.05, 0.03, 'gold', GOLD, [0.3, 0.05, 0.03]);
      P.b(C, 0, 1.07, 0.05, w + 0.1, 0.06, 0.82, 'marble', 0x2a2624, [0.25, 0.06, 0.27]);
      const n = Math.round(w / 0.5);
      for (let i = 0; i <= n; i++) P.b(C, -w / 2 + i * w / n, 0.14, 0.36, 0.06, 0.4, 0.03, 'gold', 0xc49636, [0.06, 0.2, 0.03]);
      // 上の物: ベル・スタンドの明かり・画面
      const B = K.body('ht_bell'); P.b(B, 0.4, 1.13, 0.2, 0.12, 0.02, 0.12, 'gold', GOLD, 1); P.b(B, 0.4, 1.15, 0.2, 0.08, 0.06, 0.08, 'gold', GOLD, 1);
      for (const x of [-w / 2 + 0.25, w / 2 - 0.25]) {
        const L = K.body('ht_desklamp', { lamp: true });
        P.b(L, x, 1.13, -0.05, 0.14, 0.03, 0.14, 'gold', GOLD, 1);
        P.b(L, x, 1.16, -0.05, 0.03, 0.34, 0.03, 'gold', GOLD, [0.03, 0.17, 0.03]);
        P.b(L, x, 1.5, -0.05, 0.24, 0.16, 0.24, 'lamp', 0xfff0d0, 1);
      }
      const S = K.body('ht_screen'); P.b(S, -0.3, 1.13, -0.15, 0.36, 0.26, 0.04, 'plastic', 0x1a1a1c, [0.18, 0.13, 0.04]); P.b(S, -0.3, 1.15, -0.125, 0.32, 0.22, 0.01, 'screen', 0x7ab0e0, [0.16, 0.11, 0.01]);
      // うしろの木の壁と かぎの棚
      const W = K.body('ht_backwall');
      P.b(W, 0.05, 0, -1.15, w + 0.3, 2.9, 0.12, 'wood', DARKWOOD, [0.3, 0.3, 0.12]);
      P.b(W, 0.05, 2.9, -1.15, w + 0.3, 0.12, 0.18, 'gold', GOLD, [0.3, 0.12, 0.18]);
      const KB = K.body('ht_keys', { stick: true });
      for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) P.b(KB, -0.8 + i * 0.23, 1.3 + j * 0.24, -1.06, 0.2, 0.2, 0.06, 'wood', j % 2 === i % 2 ? 0x5a3a24 : 0x4a2e1c, 1);
      P.b(KB, 0, 1.24, -1.04, 1.9, 0.06, 0.1, 'wood', 0x6a4a2a, [0.38, 0.06, 0.1]);
    },
    // ソファ(革・ボタンどめ風)
    ht_sofa(K, P, o) {
      const S = K.body('ht_sofa'), c = o.color || 0x6a2a22, w = o.w || 2.0;
      for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) for (const z of [-0.33, 0.33]) P.b(S, x, 0, z, 0.08, 0.12, 0.08, 'gold', GOLD, 1);
      P.b(S, 0, 0.12, 0, w, 0.3, 0.85, 'fabric', c, [0.25, 0.15, 0.28]);
      P.b(S, 0, 0.42, -0.33, w, 0.5, 0.2, 'fabric', c, [0.25, 0.25, 0.2]);
      for (let i = 0; i < 3; i++) P.b(S, -w / 2 + 0.2 + (i + 0.5) * (w - 0.4) / 3, 0.42, 0.02, (w - 0.4) / 3 - 0.04, 0.1, 0.62, 'fabric', 0x7a3228, [0.3, 0.1, 0.3]);
      for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) P.b(S, x, 0.42, 0.06, 0.2, 0.28, 0.72, 'fabric', c, [0.2, 0.28, 0.24]);
    },
    // ひくい机(大理石の天板)
    ht_coffee(K, P, o) {
      const T = K.body('ht_coffee'), w = o.w || 1.2;
      P.b(T, 0, 0, 0, w - 0.2, 0.36, 0.4, 'wood', DARKWOOD, [0.25, 0.18, 0.2]);
      P.b(T, 0, 0.36, 0, w, 0.06, 0.65, 'marble', 0xf0e8da, [0.3, 0.06, 0.32]);
      const V = K.body('ht_smallvase', { snd: 'ceramic_break' }); P.b(V, 0.25, 0.42, 0, 0.14, 0.26, 0.14, 'ceramic', 0xe8e0d0, 1); P.b(V, 0.25, 0.68, 0, 0.08, 0.06, 0.08, 'ceramic', 0xe8e0d0, 1);
      const B = K.body('ht_book'); P.b(B, -0.25, 0.42, 0.05, 0.3, 0.06, 0.22, 'paper', 0x2a3a5a, 1);
    },
    // 大きな花びん(床に置く・つやのある石)。ろくろで回した形。
    //   陶器(1発で割れる)だと 始まってすぐ 上半分が 倒れて 大きな点が出たので、かたい石にした
    ht_bigvase(K, P, o) {
      const V = K.body('ht_bigvase', { snd: 'ceramic_break' }), c = o.c || 0x1f3a5a;
      lathe(K, P, V, 0, 0, 0, [[0.2, 0.08, GOLD], [0.25, 0.12], [0.31, 0.2], [0.34, 0.22], [0.31, 0.06, GOLD], [0.25, 0.16], [0.15, 0.2], [0.2, 0.05, GOLD]], 'marble', c);
    },
    // 植木ばち と 丸く刈った木。
    //   はち = つやのある石(ろくろの形・金のふち)。かたいので 1発では 割れない(木が すぐ 倒れないように)
    //   葉 = 大きめの 八角形の輪切りを 6枚(下ほど 少し広く・上は すぼまる)重ねた 丸い かたまり。
    //   段ごとに 緑の濃さを変えて、日の当たる上は 明るく。点々の 細かい積み重ねには しない
    ht_planter(K, P, o) {
      const V = K.body('ht_pot', { snd: 'ceramic_break' }), pc = o.c || 0xe8e2d4;
      P.b(V, 0, 0, 0, 0.36, 0.06, 0.36, 'gold', GOLD, 1);                                                // 金の台
      lathe(K, P, V, 0, 0.06, 0, [[0.24, 0.1], [0.29, 0.3], [0.34, 0.05, GOLD]], 'marble', pc);
      const T = K.body('ht_tree'), y = 0.51;
      P.b(T, 0, y, 0, 0.5, 0.04, 0.5, 'wood', 0x3a2a1c, 1);                 // 土
      P.b(T, 0, y + 0.04, 0, 0.08, 0.16, 0.08, 'wood', 0x5a3a24, 1);       // みき
      //   小さい段(上下のはし)は 1つの箱、大きい段だけ 八角形(かたまり 12。撃たれて上が落ちても 大きな点にならない)
      let ty = y + 0.2;
      for (const [r, h, c] of [[0.27, 0.1, 0x244a22], [0.38, 0.14, 0x2a5426], [0.42, 0.18, 0x2f5c2a], [0.39, 0.15, 0x37672e], [0.31, 0.12, 0x427434], [0.17, 0.08, 0x4e803a]]) {
        if (r > 0.35) disk(K, P, T, 0, ty, 0, r, h, 'fabric', c); else P.b(T, 0, ty, 0, r * 1.7, h, r * 1.7, 'fabric', c, 1);
        ty += h;
      }
    },
    // 立つ明かり(金の柱+かさ)
    ht_floorlamp(K, P) {
      const L = K.body('ht_floorlamp', { lamp: true });
      P.b(L, 0, 0, 0, 0.36, 0.04, 0.36, 'gold', GOLD, [0.18, 0.04, 0.18]);
      P.b(L, 0, 0.04, 0, 0.04, 1.45, 0.04, 'gold', GOLD, [0.04, 0.29, 0.04]);
      P.b(L, 0, 1.49, 0, 0.1, 0.06, 0.1, 'lamp', 0xfff0c8, 1);
      P.b(L, 0, 1.55, 0, 0.46, 0.3, 0.46, 'fabric', 0xf4e8cc, [0.23, 0.3, 0.23]);
    },
    // 荷物を運ぶ 金色のカート(荷物つき・人はいない)
    ht_cart(K, P) {
      const C = K.body('ht_cart', { snd: 'gold_clang' });
      P.b(C, 0, 0.12, 0, 1.0, 0.06, 0.6, 'wood', 0x6a2a22, [0.33, 0.06, 0.3]);
      for (const x of [-0.45, 0.45]) for (const z of [-0.25, 0.25]) P.b(C, x, 0, z, 0.1, 0.12, 0.06, 'rubber', 0x1a1a1c, 1);
      for (const x of [-0.46, 0.46]) P.b(C, x, 0.18, 0, 0.04, 1.6, 0.04, 'gold', GOLD, [0.04, 0.32, 0.04]);
      P.b(C, 0, 1.78, 0, 0.96, 0.04, 0.04, 'gold', GOLD, [0.32, 0.04, 0.04]);
      P.b(C, 0, 1.82, 0, 0.04, 0.08, 0.04, 'gold', GOLD, 1);
      const L = K.body('ht_luggage');
      P.b(L, -0.15, 0.18, 0, 0.55, 0.7, 0.3, 'plastic', 0x2a3a5a, [0.28, 0.35, 0.3]);
      P.b(L, 0.26, 0.18, 0, 0.34, 0.5, 0.26, 'fabric', 0x8a5a3a, [0.34, 0.25, 0.26]);
      P.b(L, -0.1, 0.88, 0, 0.6, 0.22, 0.4, 'fabric', 0x3a4a2a, [0.3, 0.22, 0.4]);
    },
    // グランドピアノ(黒いつや塗り・どこかのメーカーのまねではない形)。前 = けん盤
    ht_piano(K, P) {
      const C = K.body('ht_piano', { snd: 'piano' }), blk = 0x0b0b0d;
      for (let i = 0; i < 9; i++) {
        const z1 = 0.75 - i * 0.2, t = Math.max(0, (i - 2) / 6), w = 1.5 - 0.85 * t * t;
        P.b(C, -0.75 + w / 2, 0.6, z1 - 0.1, w, 0.36, 0.2, 'paint', blk, [0.25, 0.18, 0.2]);
        P.b(C, -0.75 + w / 2, 0.96, z1 - 0.1, w, 0.03, 0.2, 'paint', 0x141416, [0.25, 0.03, 0.2]);
      }
      for (const [x, z] of [[-0.62, 0.62], [0.62, 0.62], [-0.45, -0.95]]) P.b(C, x, 0, z, 0.12, 0.6, 0.12, 'paint', blk, [0.12, 0.2, 0.12]);
      P.b(C, 0, 0, 0.55, 0.06, 0.6, 0.06, 'paint', blk, [0.06, 0.3, 0.06]);
      P.b(C, 0, 0.02, 0.62, 0.24, 0.04, 0.1, 'gold', GOLD, 1);
      P.b(C, 0, 0.62, 0.85, 1.5, 0.1, 0.3, 'paint', blk, [0.25, 0.1, 0.3]);
      for (const x of [-0.72, 0.72]) P.b(C, x, 0.72, 0.85, 0.06, 0.12, 0.3, 'paint', blk, [0.06, 0.12, 0.3]);
      const KY = K.body('ht_keys2');
      for (let i = 0; i < 26; i++) P.b(KY, -0.67 + i * 0.0525 + 0.026, 0.72, 0.92, 0.048, 0.025, 0.16, 'plastic', 0xf2efe6, 1);
      for (let i = 0; i < 25; i++) { if ([2, 6, 9, 13, 16, 20, 23].includes(i)) continue; P.b(KY, -0.67 + (i + 1) * 0.0525, 0.72, 0.79, 0.028, 0.05, 0.1, 'plastic', 0x101012, 1); }
      P.b(C, 0, 0.99, 0.6, 0.8, 0.26, 0.03, 'paint', blk, [0.2, 0.13, 0.03]);
      const BN = K.body('ht_bench');
      P.b(BN, 0, 0.44, 1.45, 0.8, 0.1, 0.36, 'paint', blk, [0.2, 0.1, 0.18]);
      P.b(BN, 0, 0.54, 1.45, 0.76, 0.05, 0.32, 'fabric', 0x1a1a1c, [0.19, 0.05, 0.16]);
      for (const x of [-0.34, 0.34]) for (const z of [1.31, 1.59]) P.b(BN, x, 0, z, 0.06, 0.44, 0.06, 'paint', blk, [0.06, 0.22, 0.06]);
    },
    // 赤いじゅうたんの両側の 金の柱と ビロードのロープ(z0 から z1 へ n 本)
    ht_stanchions(K, P, o) {
      const n = o.n, z0 = o.z0, sp = (o.z1 - z0) / (n - 1);
      for (let i = 0; i < n; i++) {
        const S = K.body('ht_post', { snd: 'gold_clang' }), z = z0 + i * sp;
        P.b(S, 0, 0, z, 0.3, 0.04, 0.3, 'gold', GOLD, 1);
        P.b(S, 0, 0.04, z, 0.2, 0.04, 0.2, 'gold', 0xb88a30, 1);
        P.b(S, 0, 0.08, z, 0.06, 0.84, 0.06, 'gold', GOLD, [0.06, 0.28, 0.06]);
        P.b(S, 0, 0.92, z, 0.11, 0.1, 0.11, 'gold', GOLD, 1);
        if (i < n - 1) {
          const R = K.body('ht_rope', { stick: true });
          P.b(R, 0, 0.8, z + sp / 2, 0.05, 0.05, Math.abs(sp) - 0.05, 'fabric', 0x8a1422, [0.05, 0.05, Math.abs(sp) / 3]);
          P.b(R, 0, 0.74, z + sp / 2, 0.05, 0.06, Math.abs(sp) / 3, 'fabric', 0x8a1422, 1);   // まん中の たるみ
        }
      }
    },
    // 入口の門(回転ドアの前)。しっくいの 細い柱2本の上に、重い横木(金のふち・下に 明かりの列)が 乗っているだけ。
    //   柱を1本 折ると 横木が 明かりごと 落ちる(この面の 2つ目の 見せ場)
    ht_portal(K, P, o) {
      const hw = o.hw || 1.4, ch = o.h || 3.2, CR = 0xf0e6d4;
      for (const s of [-1, 1]) {
        const C = K.body('ht_portalcol', { snd: 'marble_crack' }), x = s * hw;
        P.b(C, x, 0, 0, 0.34, 0.14, 0.34, 'marble', 0x2a2624, 1);                        // 台
        P.b(C, x, 0.14, 0, 0.26, 0.05, 0.26, 'gold', GOLD, 1);
        P.b(C, x, 0.19, 0, 0.2, ch - 0.39, 0.2, 'plaster', CR, [0.2, 0.4, 0.2]);           // 細い柱(しっくい・わりと もろい)
        for (const y of [1.1, 2.1]) P.b(C, x, y, 0, 0.23, 0.04, 0.23, 'gold', GOLD, 1);   // 金の輪
        P.b(C, x, ch - 0.2, 0, 0.3, 0.2, 0.3, 'plaster', CR, 1);                            // 柱の頭
      }
      const L = K.body('ht_lintel', { snd: 'marble_crack', landSnd: 'ceiling_fall' }), w = hw * 2 + 0.6;
      P.b(L, 0, ch, 0, w, 0.12, 0.46, 'plaster', 0xe0d4be, [0.3, 0.12, 0.23]);
      P.b(L, 0, ch + 0.12, 0, w - 0.1, 0.28, 0.4, 'plaster', CR, [0.3, 0.28, 0.2]);
      P.b(L, 0, ch + 0.2, 0.2, w - 0.2, 0.06, 0.012, 'gold', GOLD, [0.4, 0.06, 0.012]);
      P.b(L, 0, ch + 0.4, 0, w + 0.06, 0.08, 0.5, 'gold', GOLD, [0.35, 0.08, 0.25]);
      P.b(L, 0, ch + 0.48, 0, 0.7, 0.22, 0.3, 'plaster', CR, [0.35, 0.22, 0.3]);           // まん中の 飾り(山形の代わり)
      P.b(L, 0, ch + 0.56, 0.15, 0.3, 0.1, 0.012, 'gold', GOLD, 1);
      const LP = K.body('ht_portallamp', { stick: true, lamp: true });
      for (let i = 0; i < 6; i++) P.b(LP, -hw + 0.35 + i * (2 * hw - 0.7) / 5, ch - 0.08, 0.1, 0.14, 0.08, 0.14, 'lamp', 0xfff0c8, 1);
    },
    // 天井の金のふち(格子)。小梁の下に くっつく
    ht_coffer(K, P, o) {
      for (const z of o.js) {
        const G = K.body('ht_coffer', { stick: true });
        K.box(G, -4, o.y - 0.08, z - 0.16, 4, o.y, z + 0.16, 'gold', 0xc89a3a, [0.5, 0.08, 0.32]);
      }
    },
    // ---------- エリア2: 宴会場 ----------
    // 丸いテーブル(白いクロス・金の台・皿とグラスとナプキン・まん中に花)。いす4つ(白いカバー・金のリボン)も いっしょ
    ht_rtable(K, P, o) {
      const T = K.body('ht_rtable', { snd: 'wood' }), cl = 0xf6f2ea, r = 0.88;
      round(K, P, T, 0, 0, 0, 0.32, 0.04, 'gold', GOLD, [0.3, 0.04, 0.3]);
      P.b(T, 0, 0.04, 0, 0.12, 0.66, 0.12, 'gold', 0xb88a30, [0.12, 0.33, 0.12]);
      //   クロスの下の 木の天板は 見えないので 作らない(かたまりを へらす)。クロスと すそは 少し 大きく 切る
      round(K, P, T, 0, 0.7, 0, r, 0.07, 'fabric', cl, [0.45, 0.07, 0.45]);
      ring(K, P, T, 0, 0.32, 0, r, 0.42, 0.03, 'fabric', cl, [0.45, 0.42, 0.03]);
      ring(K, P, T, 0, 0.32, 0, r + 0.01, 0.05, 0.03, 'fabric', o.c || 0xc89a3a, [0.45, 0.05, 0.03]);   // すその色の帯
      const D = K.body('ht_dishes', { snd: 'ceramic_break' });
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + 0.5, x = Math.cos(a) * 0.6, z = Math.sin(a) * 0.6;
        P.b(D, x, 0.77, z, 0.24, 0.015, 0.24, 'ceramic', 0xffffff, 1);
        P.b(D, x, 0.785, z, 0.14, 0.04, 0.08, 'fabric', o.nap || 0xc8343a, 1);   // ナプキン
        P.b(D, Math.cos(a) * 0.38, 0.77, Math.sin(a) * 0.38, 0.05, 0.14, 0.05, 'glass', 0xe8f2ff, 1);   // グラス
      }
      const F = K.body('ht_flowers', { snd: 'soft' });
      P.b(F, 0, 0.77, 0, 0.16, 0.24, 0.16, 'glass', 0xd8ecf4, 1);
      P.b(F, 0, 1.01, 0, 0.2, 0.03, 0.2, 'gold', GOLD, 1);
      const FC = o.fl || [0xf4c8d4, 0xffffff, 0xe85a7a, 0xf8e0a8];
      P.b(F, 0, 1.04, 0, 0.36, 0.1, 0.36, 'fabric', 0x3a6a34, 1);
      for (let k = 0; k < 5; k++) P.b(F, [0, -0.12, 0.12, 0, 0][k], 1.14 + (k === 0 ? 0.04 : 0), [0, 0, 0, -0.12, 0.12][k], 0.16, 0.12, 0.16, 'fabric', FC[k % FC.length], 1);
      // いす(白いカバー・金の脚・背に金のリボン)
      for (const [cx, cz, f] of [[0, -1.12, '+z'], [0, 1.12, '-z'], [-1.12, 0, '+x'], [1.12, 0, '-x']]) {
        if (o.skip && o.skip.includes(f)) continue;
        const C = K.body('ht_bchair', { snd: 'soft' });
        for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) rb(P, C, f, cx, cz, x, 0, z, 0.04, 0.45, 0.04, 'gold', GOLD);
        rb(P, C, f, cx, cz, 0, 0.45, 0, 0.46, 0.08, 0.46, 'fabric', cl);
        rb(P, C, f, cx, cz, 0, 0.12, 0.215, 0.46, 0.33, 0.03, 'fabric', cl);   // 前に たれる カバー
        rb(P, C, f, cx, cz, 0, 0.53, -0.2, 0.46, 0.55, 0.06, 'fabric', cl);
        rb(P, C, f, cx, cz, 0, 0.7, -0.238, 0.47, 0.08, 0.02, 'fabric', o.sash || 0xc89a3a);   // リボン
        rb(P, C, f, cx, cz, 0, 0.62, -0.254, 0.14, 0.2, 0.02, 'fabric', o.sash || 0xc89a3a);
      }
    },
    // ウエディングケーキ(小さな丸いテーブルの上に 4段・リボン・赤い実・てっぺんに花)
    ht_cake(K, P, o) {
      const T = K.body('ht_caketable', { snd: 'wood' }), cl = 0xf6f2ea;
      round(K, P, T, 0, 0, 0, 0.28, 0.04, 'gold', GOLD, [0.28, 0.04, 0.28]);
      P.b(T, 0, 0.04, 0, 0.1, 0.66, 0.1, 'gold', 0xb88a30, [0.1, 0.33, 0.1]);
      round(K, P, T, 0, 0.7, 0, 0.6, 0.06, 'fabric', cl, [0.3, 0.06, 0.3]);
      ring(K, P, T, 0, 0.3, 0, 0.6, 0.4, 0.03, 'fabric', 0xf0d8dc, [0.3, 0.2, 0.03]);
      round(K, P, T, 0, 0.76, 0, 0.42, 0.03, 'gold', GOLD, [0.3, 0.03, 0.3]);   // 金の台
      let y = 0.79;
      for (const [r, h] of [[0.36, 0.22], [0.27, 0.2], [0.19, 0.18], [0.12, 0.14]]) {
        const C = K.body('ht_cake', { snd: 'soft' });
        round(K, P, C, 0, y, 0, r, h, 'fabric', 0xfaf6ee, [0.2, h, 0.2]);
        ring(K, P, C, 0, y + 0.02, 0, r + 0.012, 0.04, 0.024, 'fabric', 0xf0b8c8, [0.2, 0.04, 0.024]);   // リボン
        ring(K, P, C, 0, y + h - 0.02, 0, r + 0.008, 0.03, 0.02, 'fabric', 0xfffcf4, [0.2, 0.03, 0.02]);   // クリームのふち
        for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; P.b(C, Math.cos(a) * (r - 0.05), y + h, Math.sin(a) * (r - 0.05), 0.04, 0.04, 0.04, 'fabric', 0xc8202a, 1); }   // 赤い実
        y += h;
      }
      const F = K.body('ht_caketop', { snd: 'soft' }); P.b(F, 0, y, 0, 0.12, 0.06, 0.12, 'fabric', 0xf4c8d4, 1); P.b(F, 0, y + 0.06, 0, 0.07, 0.05, 0.07, 'fabric', 0xffffff, 1);
    },
    // シャンパンのグラスの塔(4×4 → 3×3 → 2×2 → 1。グラス1つずつ 細かく割れる)
    ht_champagne(K, P, o) {
      const T = K.body('ht_champtable', { snd: 'wood' }), cl = 0xf6f2ea;
      round(K, P, T, 0, 0, 0, 0.28, 0.04, 'gold', GOLD, [0.28, 0.04, 0.28]);
      P.b(T, 0, 0.04, 0, 0.1, 0.66, 0.1, 'gold', 0xb88a30, [0.1, 0.33, 0.1]);
      round(K, P, T, 0, 0.7, 0, 0.62, 0.06, 'fabric', cl, [0.3, 0.06, 0.3]);
      ring(K, P, T, 0, 0.3, 0, 0.62, 0.4, 0.03, 'fabric', 0xc89a3a, [0.3, 0.2, 0.03]);
      const s = 0.15, gh = 0.142;
      for (let lv = 0; lv < 5; lv++) {
        const n = 5 - lv, y0 = 0.76 + lv * gh;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x = (i - (n - 1) / 2) * s, z = (j - (n - 1) / 2) * s, G = K.body('ht_coupe', { shatter: true, snd: 'glass_small', once: lv === 4 ? 'glass_fine' : undefined });
          P.b(G, x, y0, z, 0.07, 0.012, 0.07, 'glass', 0xe8f2ff, 1);          // 台
          P.b(G, x, y0 + 0.012, z, 0.026, 0.07, 0.026, 'glass', 0xe8f2ff, 1); // 足
          P.b(G, x, y0 + 0.082, z, s, 0.016, s, 'glass', 0xdceef8, 1);         // 杯
          P.b(G, x, y0 + 0.098, z, s - 0.01, 0.026, s - 0.01, 'gold', 0xe8c060, 1);   // シャンパン(金色)
          P.b(G, x, y0 + 0.124, z, s, 0.018, s, 'glass', 0xf4faff, 1);           // ふち
        }
      }
    },
    // ステージ(低い台・金のふち・赤い幕・金の背景・演台・花の台)。壁に つける。前 = +z
    ht_stage(K, P, o) {
      const w = o.w || 4.6, S = K.body('ht_stage', { snd: 'wood' }), d = 1.8;
      P.b(S, 0, 0, d / 2, w, 0.45, d, 'wood', 0x3a2418, [0.4, 0.225, 0.4]);
      P.b(S, 0, 0.36, d + 0.005, w, 0.06, 0.012, 'gold', GOLD, [0.4, 0.06, 0.012]);
      P.b(S, 0, 0, d + 0.2, 1.4, 0.15, 0.4, 'wood', 0x3a2418, [0.35, 0.15, 0.2]); P.b(S, 0, 0, d + 0.05, 1.4, 0.3, 0.1, 'wood', 0x3a2418, [0.35, 0.3, 0.1]);   // 段
      P.b(S, 0, 0.45, d / 2, w - 0.04, 0.02, d - 0.04, 'carpet', 0x7a1a22, [0.4, 0.02, 0.4]);
      const B = K.body('ht_backdrop', { stick: true, snd: 'soft' });
      P.b(B, 0, 0.45, 0.03, w - 1.2, 3.4, 0.06, 'fabric', 0xe8d8b0, [0.3, 0.3, 0.06]);
      for (let k = 0; k < 7; k++) P.b(B, -(w - 1.2) / 2 + 0.2 + k * ((w - 1.6) / 6), 0.45, 0.07, 0.08, 3.4, 0.02, 'gold', GOLD, [0.08, 0.4, 0.02]);
      P.b(B, 0, 2.5, 0.08, 1.1, 1.1, 0.02, 'gold', 0xe0b850, [0.25, 0.25, 0.02]);   // まん中の金の丸(四角を重ねて)
      P.b(B, 0, 2.65, 0.1, 0.8, 0.8, 0.02, 'fabric', 0xf4ecd8, [0.2, 0.2, 0.02]);
      for (const sx of [-1, 1]) {   // 赤い幕(ひだ)
        for (let k = 0; k < 4; k++) P.b(B, sx * (w / 2 - 0.15 - k * 0.14), 0.45, 0.06 + (k % 2) * 0.05, 0.16, 3.4, 0.1, 'fabric', k % 2 ? 0x8a1422 : 0x7a1220, [0.16, 0.4, 0.1]);
        P.b(B, sx * (w / 2 - 0.36), 1.6, 0.18, 0.5, 0.08, 0.06, 'gold', GOLD, 1);   // 幕の金のひも
      }
      P.b(B, 0, 3.85, 0.1, w, 0.4, 0.14, 'fabric', 0x8a1422, [0.3, 0.2, 0.14]);   // 上の たれ幕
      P.b(B, 0, 3.85, 0.17, w, 0.05, 0.012, 'gold', GOLD, [0.4, 0.05, 0.012]);
      const Pd = K.body('ht_podium', { snd: 'wood' });   // 演台(人はいない)
      P.b(Pd, -1.2, 0.47, 1.0, 0.6, 1.0, 0.45, 'wood', 0x5a3420, [0.3, 0.25, 0.22]); P.b(Pd, -1.2, 1.47, 0.96, 0.66, 0.05, 0.55, 'wood', 0x3a2418, 1); P.b(Pd, -1.2, 0.9, 1.226, 0.3, 0.2, 0.008, 'gold', GOLD, 1);
      P.b(Pd, -1.2, 1.52, 0.95, 0.03, 0.3, 0.03, 'metal', 0x2a2a2c, 1); P.b(Pd, -1.2, 1.82, 0.95, 0.05, 0.08, 0.05, 'metal', 0x2a2a2c, 1);
      for (const sx of [-1, 1]) {   // 花の台(金の柱の上に 花の山)
        const Fs = K.body('ht_flowerstand', { snd: 'gold_clang' }), x = sx * (w / 2 - 0.5);
        P.b(Fs, x, 0.47, 1.5, 0.3, 0.04, 0.3, 'gold', GOLD, 1); P.b(Fs, x, 0.51, 1.5, 0.06, 1.0, 0.06, 'gold', GOLD, [0.06, 0.25, 0.06]);
        P.b(Fs, x, 1.51, 1.5, 0.3, 0.12, 0.3, 'gold', GOLD, 1);
        P.b(Fs, x, 1.63, 1.5, 0.56, 0.18, 0.56, 'fabric', 0x3a6a34, 1);
        for (let k = 0; k < 5; k++) P.b(Fs, x + [0, -0.17, 0.17, 0, 0][k], 1.81 + (k === 0 ? 0.08 : 0), 1.5 + [0, 0, 0, -0.17, 0.17][k], 0.24, 0.18, 0.24, 'fabric', [0xffffff, 0xf4c8d4, 0xf8e0a8, 0xe85a7a, 0xffffff][k], 1);
      }
    },

    // ---------- エリア3: ホテルのバー ----------
    // 光るボトルの塔(両面の 黒い木の台・まん中に 光る石の板・ガラスの棚に びん)。前 = +z
    ht_bottletower(K, P, o) {
      const w = o.w || 2.4, S = K.body('ht_btower', { snd: 'wood' }), d = 0.6;
      P.b(S, 0, 0, 0, w, 0.9, d, 'wood', 0x2a1810, [0.3, 0.3, 0.3]);
      P.b(S, 0, 0.3, d / 2 + 0.005, w - 0.1, 0.04, 0.012, 'gold', GOLD, [0.4, 0.04, 0.012]);
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) P.b(S, x, 0.9, 0, 0.1, 1.55, d, 'gold', 0xb88a30, [0.1, 0.3, 0.3]);
      P.b(S, 0, 2.45, 0, w, 0.1, d, 'gold', GOLD, [0.3, 0.1, 0.3]);
      const O = K.body('ht_onyx', { stick: true, lamp: true, snd: 'marble_crack' });   // 光る石(はちみつ色・すじ)
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) P.b(O, -w / 2 + 0.1 + (i + 0.5) * (w - 0.2) / 8, 0.9 + j * 0.31, 0, (w - 0.2) / 8, 0.31, 0.06, 'led', (i * 3 + j * 5) % 7 < 2 ? 0xffc880 : (i + j) % 2 ? 0xffa850 : 0xffb460, 1);
      for (const y of [1.25, 1.7, 2.12]) {
        const G = K.body('ht_glassshelf', { shatter: true, stick: true }); P.b(G, 0, y, 0.17, w - 0.2, 0.02, 0.28, 'glass', 0xe0eef6, [0.1, 0.02, 0.1]);
        const n = Math.round((w - 0.3) / 0.14), BC = [0x2a4a1e, 0x5a1a14, 0x8a6a2a, 0xd8e8f0, 0x1e2a4a, 0xb8862a];
        for (let k = 0; k < n; k++) {
          const B = K.body('ht_bottle', { snd: 'bottle_break' }), x = -w / 2 + 0.2 + k * (w - 0.4) / (n - 1), tall = (k * 7) % 3 === 0;
          P.b(B, x, y + 0.02, 0.2, 0.08, tall ? 0.24 : 0.18, 0.08, 'bottle', BC[(k * 5 + Math.round(y * 10)) % BC.length], 1);
          P.b(B, x, y + 0.02 + (tall ? 0.24 : 0.18), 0.2, 0.03, 0.08, 0.03, 'bottle', 0x2a3a20, 1);
          P.b(B, x, y + 0.02 + (tall ? 0.32 : 0.26), 0.2, 0.036, 0.025, 0.036, 'gold', GOLD, 1);
          if (k % 2) P.b(B, x, y + 0.08, 0.242, 0.06, 0.06, 0.004, 'paper', 0xf2ead8, 1);   // 名札(文字なし)
        }
      }
    },
    // バーのカウンター(前 = +z がお客さん側。前は ひし形の革・金の足かけ・黒い大理石の天板)
    ht_barcounter(K, P, o) {
      const w = o.w || 3.6, C = K.body('ht_bcounter', { snd: 'wood' }), d = 0.65;
      P.b(C, 0, 0, 0, w, 0.1, d, 'marble', 0x141214, [0.4, 0.1, 0.33]);
      P.b(C, 0, 0.1, -0.03, w - 0.04, 0.95, d - 0.06, 'wood', 0x2a1810, [0.3, 0.24, 0.3]);
      for (let i = 0; i < Math.round(w / 0.3); i++) for (let j = 0; j < 3; j++) P.b(C, -w / 2 + 0.15 + i * 0.3, 0.16 + j * 0.3, 0.28, 0.28, 0.28, 0.03, 'fabric', (i + j) % 2 ? 0x5a2a1a : 0x4a2214, 1);   // ひし形の革(色ちがいの升)
      P.b(C, 0, 0.25, d / 2 + 0.12, w, 0.05, 0.05, 'gold', GOLD, [0.4, 0.05, 0.05]);   // 足かけ
      for (let k = 0; k < 5; k++) P.b(C, -w / 2 + 0.2 + k * (w - 0.4) / 4, 0.25, d / 2 + 0.03, 0.04, 0.04, 0.13, 'gold', GOLD, 1);
      P.b(C, 0, 1.05, 0.03, w + 0.1, 0.06, d + 0.12, 'marble', 0x1a1618, [0.3, 0.06, 0.25]);
      P.b(C, 0, 1.05, d / 2 + 0.09, w + 0.1, 0.06, 0.02, 'gold', GOLD, [0.4, 0.06, 0.02]);
      const G = K.body('ht_cocktails', { snd: 'glass_small' });   // カクテルのグラス(逆三角の形)
      for (let k = 0; k < 4; k++) { const x = -1.3 + k * 0.85; P.b(G, x, 1.11, 0.15, 0.06, 0.01, 0.06, 'glass', 0xe8f2ff, 1); P.b(G, x, 1.12, 0.15, 0.015, 0.09, 0.015, 'glass', 0xe8f2ff, 1); P.b(G, x, 1.21, 0.15, 0.06, 0.03, 0.06, 'glass', [0xe83a5a, 0x3ac8e8, 0xf2d47a, 0x7ae83a][k], 1); P.b(G, x, 1.24, 0.15, 0.12, 0.03, 0.12, 'glass', 0xe8f2ff, 1); }
      const M = K.body('ht_barthings', { snd: 'metal' });
      P.b(M, 0.95, 1.11, -0.1, 0.09, 0.2, 0.09, 'chrome', 0xd8dadc, 1); P.b(M, 0.95, 1.31, -0.1, 0.06, 0.06, 0.06, 'chrome', 0xd8dadc, 1);   // シェーカー
      P.b(M, -0.5, 1.11, -0.1, 0.24, 0.22, 0.24, 'chrome', 0xc8cacc, 1); P.b(M, -0.5, 1.33, -0.1, 0.08, 0.2, 0.08, 'bottle', 0x1e3a1e, 1); P.b(M, -0.5, 1.53, -0.1, 0.04, 0.03, 0.04, 'gold', GOLD, 1);   // 氷の入れ物と びん
      for (const x of [-1.6, 0.2, 1.65]) { P.b(M, x, 1.11, 0.0, 0.08, 0.08, 0.08, 'glass', 0xf0e0c0, 1); P.b(M, x, 1.13, 0.0, 0.04, 0.04, 0.04, 'lamp', 0xffc060, 1); }   // ろうそくの明かり
    },
    // バーの いす(金の脚・丸い革の座面・低い背)。前 = +z
    ht_barstool(K, P, o) {
      const S = K.body('ht_bstool', { snd: 'gold_clang' }), c = o.c || 0x5a2a1a;
      round(K, P, S, 0, 0, 0, 0.22, 0.03, 'gold', GOLD, [0.22, 0.03, 0.22]);
      P.b(S, 0, 0.03, 0, 0.06, 0.66, 0.06, 'gold', GOLD, [0.06, 0.33, 0.06]);
      P.b(S, 0, 0.3, 0, 0.36, 0.03, 0.03, 'gold', GOLD, 1); P.b(S, 0, 0.3, 0, 0.03, 0.03, 0.36, 'gold', GOLD, 1);
      round(K, P, S, 0, 0.69, 0, 0.21, 0.08, 'fabric', c, [0.21, 0.08, 0.21]);
      P.b(S, 0, 0.77, -0.17, 0.34, 0.18, 0.06, 'fabric', c, 1);
    },
    // ひじかけの ビロードの いす と 小さな丸い机(前 = +z)
    ht_lounge(K, P, o) {
      const S = K.body('ht_lounge', { snd: 'soft' }), c = o.c || 0x1e4a3a;
      for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) P.b(S, x, 0, z, 0.05, 0.12, 0.05, 'gold', GOLD, 1);
      P.b(S, 0, 0.12, 0, 0.8, 0.3, 0.75, 'fabric', c, [0.27, 0.15, 0.25]);
      P.b(S, 0, 0.42, 0.04, 0.56, 0.1, 0.6, 'fabric', c + 0x0a0a0a, 1);
      P.b(S, 0, 0.42, -0.3, 0.8, 0.55, 0.15, 'fabric', c, [0.27, 0.27, 0.15]);
      for (const x of [-0.34, 0.34]) P.b(S, x, 0.42, 0.04, 0.12, 0.26, 0.6, 'fabric', c, 1);
      const T = K.body('ht_sidetable', { snd: 'marble_crack' }), tx = o.tx || 0.75;
      round(K, P, T, tx, 0, 0, 0.18, 0.03, 'gold', GOLD, [0.18, 0.03, 0.18]); P.b(T, tx, 0.03, 0, 0.05, 0.5, 0.05, 'gold', GOLD, 1);
      round(K, P, T, tx, 0.53, 0, 0.24, 0.04, 'marble', 0x1a1618, [0.24, 0.04, 0.24]);
      P.b(T, tx, 0.57, 0, 0.07, 0.1, 0.07, 'glass', 0xf0d080, 1);
    },
    // ガラスの玉の つり下げ明かり。top = 小梁の下
    ht_globe(K, P, o) {
      const L = K.body('ht_globe', { stick: true, lamp: true, snd: 'glass_small' }), top = o.top, len = o.len || 0.8;
      P.b(L, 0, top - len, 0, 0.015, len, 0.015, 'metal', 0x2a2a2c, 1);
      P.b(L, 0, top - len - 0.04, 0, 0.08, 0.04, 0.08, 'gold', GOLD, 1);
      lathe(K, P, L, 0, top - len - 0.3, 0, [[0.08, 0.05], [0.13, 0.08], [0.14, 0.06], [0.1, 0.07]], 'glass', 0xffe8b8);
      P.b(L, 0, top - len - 0.2, 0, 0.08, 0.1, 0.08, 'lamp', 0xffd080, 1);
    },
    // 窓の外の 夜の町(ビルの形・明かりの窓)。壁の外の面に はる。前 = +z が 部屋の内側
    ht_skyline(K, P, o) {
      const w = o.w || 9, S = K.body('ht_skyline', { stick: true, cnt: false });
      P.b(S, 0, 0, -0.22, w, 4.2, 0.04, 'paint', 0x0c1028, [0.6, 0.6, 0.04]);
      let x = -w / 2 + 0.2; let i = 0;
      while (x < w / 2 - 0.4) {
        const bw = 0.5 + ((i * 37) % 5) * 0.12, bh = 1.2 + ((i * 53) % 7) * 0.35;
        P.b(S, x + bw / 2, 0, -0.1, bw + 0.09, bh, 0.2, 'paint', i % 2 ? 0x1a1e34 : 0x22263e, [bw, 0.5, 0.04]);
        for (let r = 0; r < Math.floor(bh / 0.25) - 1; r++) for (let c = 0; c < Math.floor(bw / 0.16); c++) if (((r * 7 + c * 3 + i) % 5) < 2) P.b(S, x + 0.08 + c * 0.16, 0.25 + r * 0.25, 0.006, 0.08, 0.1, 0.012, 'led', (r + c + i) % 3 ? 0xffd890 : 0xfff2d0, 1);
        x += bw + 0.08; i++;
      }
    },
    // ---- ここから エリア4(屋内プール)・エリア5(スイートルーム)の物 ----
    // 床より高い プール(タイルの ふち・白い大理石の 天板・水)。水は 数えない・動かない
    ht_pool(K, P, o) {
      const w = o.w || 4.0, d = o.d || 2.8, h = 0.5, t = 0.25, R = K.body('ht_poolrim', { snd: 'ceramic_break' });
      for (const s of [-1, 1]) { P.b(R, 0, 0, s * (d / 2 - t / 2), w, h, t, 'ceramic', 0x8ad0e8, [0.3, 0.25, t]); P.b(R, s * (w / 2 - t / 2), 0, 0, t, h, d - 2 * t, 'ceramic', 0x8ad0e8, [t, 0.25, 0.3]); }
      for (const s of [-1, 1]) { P.b(R, 0, h, s * (d / 2 - t / 2), w + 0.08, 0.06, t + 0.08, 'marble', 0xf4f0ea, [0.4, 0.06, t + 0.08]); P.b(R, s * (w / 2 - t / 2), h, 0, t + 0.08, 0.06, d - 2 * t - 0.08, 'marble', 0xf4f0ea, [t + 0.08, 0.06, 0.4]); }
      for (let i = 0; i < Math.round(w / 0.3); i++) P.b(R, -w / 2 + 0.15 + i * 0.3, 0.2, d / 2 + 0.006, 0.12, 0.12, 0.016, 'ceramic', i % 2 ? 0x2a6ab8 : 0xf4f0ea, 1);   // 手前の 模様タイル
      const W = K.body('ht_water', { cnt: false, fixed: true }); P.b(W, 0, 0, 0, w - 2 * t, h - 0.08, d - 2 * t, 'glass', 0x2a9ad0, [0.6, h - 0.08, 0.6]);
      const L = K.body('ht_poollight', { stick: true }); for (const s of [-1, 1]) P.b(L, s * (w / 2 - t - 0.005), 0.15, 0, 0.02, 0.12, 0.3, 'lamp', 0x9ae8ff, 1);
    },
    // ウォータースライダー(青い 柱の 塔・はしご・上の台・うねりながら 下りる すべり台)
    ht_slide(K, P, o) {
      const S = K.body('ht_slide', { snd: 'plastic', landSnd: 'heavy_land' }), H = o.h || 2.2, C = 0x2a8ad8;
      for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) P.b(S, x, 0, z, 0.1, H + 0.9, 0.1, 'metal', 0xe8e8e8, [0.1, (H + 0.9) / 6, 0.1]);
      P.b(S, 0, H, 0, 0.96, 0.1, 0.96, 'plastic', 0xf0c040, [0.32, 0.1, 0.32]);   // 上の台
      for (const [x, z, w, d] of [[0, -0.45, 0.9, 0.05], [-0.45, 0, 0.05, 0.9], [0.45, 0, 0.05, 0.9]]) P.b(S, x, H + 0.1, z, w, 0.6, d, 'plastic', 0xe84a3a, [Math.max(0.05, w / 3), 0.3, Math.max(0.05, d / 3)]);   // 手すり
      for (let i = 0; i < 8; i++) P.b(S, 0.52, 0.2 + i * (H - 0.1) / 8, 0.3, 0.08, 0.04, 0.4, 'chrome', 0xd0d4d8, 1);   // はしご
      P.b(S, 0.52, 0, 0.12, 0.04, H + 0.2, 0.04, 'chrome', 0xd0d4d8, [0.04, 0.4, 0.04]); P.b(S, 0.52, 0, 0.48, 0.04, H + 0.2, 0.04, 'chrome', 0xd0d4d8, [0.04, 0.4, 0.04]);
      // すべり台: 台の前(+z)から 下へ。1段ごとに 少し横(-x)へ まがる
      const n = 9, ex = o.ex || -1.3, ez = o.ez || 1.6;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = ex * Math.sin(t * Math.PI / 2), z = 0.55 + (ez - 0.55) * t, y = H - 0.05 - (H - 0.55) * t;
        P.b(S, x, y - 0.13, z, 0.78, 0.26, 0.42, 'plastic', i % 2 ? C : 0x3a9ae8, [0.39, 0.26, 0.42]);
        for (const s of [-1, 1]) P.b(S, x + s * 0.38, y + 0.1, z, 0.06, 0.22, 0.42, 'plastic', 0x1e6ab0, 1);
      }
      for (const [x, z] of [[ex * 0.7, 0.55 + (ez - 0.55) * 0.5], [ex * 0.95, 0.55 + (ez - 0.55) * 0.8]]) { const y = H - 0.05 - (H - 0.55) * (z - 0.55) / (ez - 0.55); P.b(S, x, 0, z, 0.08, y - 0.2, 0.08, 'metal', 0xe8e8e8, [0.08, 0.3, 0.08]); }   // すべり台を 下から ささえる柱
    },
    // 飛びこみ台(白い台・青い 板が プールの上へ のびる・手すり)
    ht_diving(K, P, o) {
      const D = K.body('ht_diving', { snd: 'concrete' }), L = o.len || 1.7;
      P.b(D, 0, 0, 0, 0.7, 0.8, 0.7, 'concrete', 0xf0ece4, [0.35, 0.27, 0.35]);
      const B = K.body('ht_board', { snd: 'plastic' }); P.b(B, -L / 2 + 0.3, 0.8, 0, L, 0.07, 0.5, 'plastic', 0x2a6ab8, [0.34, 0.07, 0.25]);
      for (const s of [-1, 1]) { P.b(D, 0.25, 0.8, s * 0.3, 0.04, 0.7, 0.04, 'chrome', 0xd0d4d8, [0.04, 0.35, 0.04]); P.b(D, 0.05, 1.46, s * 0.3, 0.44, 0.04, 0.04, 'chrome', 0xd0d4d8, 1); }
    },
    // プールの 寝いす(白い わく・青い クッション)。長さは z
    ht_lounger(K, P, o) {
      const L = K.body('ht_lounger', { snd: 'plastic' }), c = o.c || 0x3a8ad8;
      for (const [x, z] of [[-0.26, -0.8], [0.26, -0.8], [-0.26, 0.8], [0.26, 0.8]]) P.b(L, x, 0, z, 0.05, 0.3, 0.05, 'plastic', 0xf4f4f0, [0.05, 0.3, 0.05]);
      P.b(L, 0, 0.3, 0.1, 0.6, 0.06, 1.5, 'plastic', 0xf4f4f0, [0.3, 0.06, 0.375]);
      P.b(L, 0, 0.36, 0.15, 0.56, 0.06, 1.4, 'fabric', c, [0.28, 0.06, 0.35]);
      P.b(L, 0, 0.3, -0.72, 0.6, 0.55, 0.12, 'plastic', 0xf4f4f0, [0.3, 0.275, 0.12]);   // せもたれ
      P.b(L, 0, 0.4, -0.64, 0.56, 0.42, 0.06, 'fabric', c, [0.28, 0.21, 0.06]);
      const T = K.body('ht_towel', { snd: 'soft' }); P.b(T, 0, 0.42, 0.5, 0.5, 0.05, 0.36, 'fabric', 0xf0f0ea, [0.25, 0.05, 0.18]);
    },
    // パラソル(重い台・白い柱・しまの かさ)
    ht_umbrella(K, P, o) {
      const U = K.body('ht_umbrella', { snd: 'soft' }), h = o.h || 2.3;
      P.b(U, 0, 0, 0, 0.4, 0.12, 0.4, 'concrete', 0xd8d2c6, [0.2, 0.12, 0.2]);
      P.b(U, 0, 0.12, 0, 0.05, h - 0.12, 0.05, 'chrome', 0xe8e8e8, [0.05, h / 4, 0.05]);
      P.b(U, 0, h - 0.12, 0, 0.42, 0.42, 0.42, 'fabric', 0xf4f0e8, 1);   // まん中(柱の上)
      for (let k = 0; k < 4; k++) { const r = 1.05 - k * 0.25; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.b(U, Math.cos(a) * r * 0.62, h - 0.08 + k * 0.08, Math.sin(a) * r * 0.62, r * 0.55, 0.11, r * 0.55, 'fabric', (i + k) % 2 ? 0xe84a3a : 0xf4f0e8, 1); } }
    },
    // ヤシの 鉢(白い鉢・細い みき・葉が 広がる)
    ht_palm(K, P) {
      const V = K.body('ht_palmpot', { snd: 'ceramic_break' }); lathe(K, P, V, 0, 0, 0, [[0.28, 0.1], [0.34, 0.4], [0.38, 0.06]], 'ceramic', 0xf4f0ea);
      const T = K.body('ht_palm');
      for (let i = 0; i < 6; i++) P.b(T, Math.sin(i * 0.5) * 0.06, 0.56 + i * 0.28, 0, 0.12 - i * 0.008, 0.3, 0.12 - i * 0.008, 'wood', i % 2 ? 0x7a5a38 : 0x6a4a2a, 1);
      const ty = 0.56 + 6 * 0.28;
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; for (let j = 0; j < 4; j++) P.b(T, Math.cos(a) * (0.1 + j * 0.2), ty - j * 0.09, Math.sin(a) * (0.1 + j * 0.2), 0.24, 0.11, 0.24, 'fabric', j % 2 ? 0x2f7a32 : 0x3a8a3a, 1); }
    },
    // 浮き輪(壁かけ・赤と白)
    ht_buoy(K, P, o) {
      const B = K.body('ht_buoy', { stick: true, snd: 'soft' }), y = o.by || 1.6, r = 0.3;
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P.b(B, Math.cos(a) * r, y + Math.sin(a) * r - 0.06, 0, 0.17, 0.17, 0.12, 'plastic', k % 3 ? 0xf4f0e8 : 0xe83a2a, 1); }
      P.b(B, 0, y + r + 0.05, -0.03, 0.06, 0.12, 0.06, 'metal', 0x9aa0a6, 1);
    },
    // タオルの たな(木・色とりどりの タオル)
    ht_towels(K, P) {
      const S = K.body('ht_towelshelf', { snd: 'wood' });
      for (const s of [-1, 1]) P.b(S, s * 0.58, 0, 0, 0.04, 1.6, 0.42, 'wood', 0xc8a070, [0.04, 0.4, 0.42]);
      for (let r = 0; r < 4; r++) P.b(S, 0, r * 0.5, 0, 1.12, 0.04, 0.42, 'wood', 0xc8a070, [0.37, 0.04, 0.42]);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const T = K.body('ht_towel', { snd: 'soft' }); P.b(T, -0.39 + i * 0.26, 0.04 + r * 0.5, 0.02, 0.24, 0.12 + (i % 2) * 0.06, 0.34, 'fabric', [0xf4f0ea, 0x3a8ad8, 0xe8c040, 0xe84a3a][(i + r) % 4], [0.24, 0.09, 0.17]); }
    },
    // 天蓋つきの 大きい ベッド(頭の板・白い ふとん・まくら・金の柱4本・上の布・すその布)
    ht_bed(K, P) {
      const B = K.body('ht_bed', { snd: 'wood' }), W = 2.1, L = 2.3, H = 2.5;
      P.b(B, 0, 0, 0, W, 0.35, L, 'wood', DARKWOOD, [0.35, 0.35, 0.38]);
      P.b(B, 0, 0.35, -L / 2 + 0.06, W, 1.0, 0.12, 'wood', 0x4a2e1e, [0.35, 0.33, 0.12]);   // 頭の板
      for (let i = 0; i < 5; i++) P.b(B, -0.84 + i * 0.42, 0.55, -L / 2 + 0.125, 0.3, 0.6, 0.02, 'fabric', 0x8a2a3a, [0.3, 0.3, 0.02]);
      for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) for (const z of [-L / 2 + 0.06, L / 2 - 0.06]) P.b(B, x, 0.35, z, 0.1, H - 0.35, 0.1, 'gold', GOLD, [0.1, (H - 0.35) / 5, 0.1]);
      for (const z of [-L / 2 + 0.06, L / 2 - 0.06]) P.b(B, 0, H, z, W, 0.1, 0.12, 'gold', GOLD, [0.35, 0.1, 0.12]);
      for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) P.b(B, x, H, 0, 0.12, 0.1, L - 0.24, 'gold', GOLD, [0.12, 0.1, 0.38]);
      const M = K.body('ht_mattress', { snd: 'soft' }); P.b(M, 0, 0.35, 0.08, W - 0.2, 0.25, L - 0.3, 'fabric', 0xf4f0ea, [0.38, 0.25, 0.4]);
      P.b(M, 0, 0.6, 0.35, W - 0.16, 0.06, L - 0.85, 'fabric', 0xd8c49a, [0.38, 0.06, 0.36]);   // 上がけ
      for (let i = 0; i < 4; i++) { const Pw = K.body('ht_pillow', { snd: 'soft' }); P.b(Pw, -0.66 + i * 0.44, 0.6, -L / 2 + 0.38, 0.4, 0.16, 0.3, 'fabric', i % 3 ? 0xf8f4ee : 0x8a2a3a, [0.2, 0.16, 0.3]); }
      const C = K.body('ht_canopy', { stick: true, snd: 'soft' }); P.b(C, 0, H + 0.1, 0, W, 0.05, L, 'fabric', 0xf0e4cc, [0.42, 0.05, 0.46]);
      for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) for (const z of [-L / 2 + 0.2, L / 2 - 0.2]) P.b(C, x, 0.6, z, 0.06, H - 0.5, 0.3, 'fabric', 0xe8d8b8, [0.06, (H - 0.5) / 4, 0.3]);   // すその布
    },
    // 大理石の バスタブ(白い 外がわ・金の じゃ口・中に 水)
    ht_tub(K, P) {
      const T = K.body('ht_tub', { snd: 'marble_crack' }), w = 1.8, d = 0.9, h = 0.6, t = 0.14;
      P.b(T, 0, 0, 0, w, 0.12, d, 'marble', 0xf4f0ea, [0.3, 0.12, 0.3]);
      for (const s of [-1, 1]) { P.b(T, 0, 0.12, s * (d / 2 - t / 2), w, h - 0.12, t, 'marble', 0xf0ece4, [0.3, 0.24, t]); P.b(T, s * (w / 2 - t / 2), 0.12, 0, t, h - 0.12, d - 2 * t, 'marble', 0xf0ece4, [t, 0.24, 0.31]); }
      for (const s of [-1, 1]) P.b(T, 0, h, s * (d / 2 - t / 2), w + 0.04, 0.04, t + 0.04, 'gold', GOLD, [0.3, 0.04, t + 0.04]);
      P.b(T, -w / 2 + 0.07, h, 0, 0.1, 0.3, 0.1, 'gold', GOLD, 1); P.b(T, -w / 2 + 0.17, h + 0.22, 0, 0.22, 0.06, 0.06, 'gold', GOLD, 1);
      const W = K.body('ht_tubwater', { cnt: false }); P.b(W, 0, 0.12, 0, w - 2 * t, h - 0.2, d - 2 * t, 'glass', 0x8ad8f0, [0.38, h - 0.2, 0.31]);
      for (let i = 0; i < 3; i++) { const Bt = K.body('ht_tubbottle', { snd: 'bottle_break' }); P.b(Bt, w / 2 - 0.07, h, -0.2 + i * 0.2, 0.07, 0.16, 0.07, 'bottle', [0xe8c0d0, 0xc0e0f0, 0xf0e0a0][i], 1); }
    },
    // 鏡の 化粧台(木の台・大きな鏡・小びん)
    ht_vanity(K, P) {
      const V = K.body('ht_vanity', { snd: 'wood' });
      P.b(V, 0, 0, 0, 1.3, 0.78, 0.5, 'wood', DARKWOOD, [0.325, 0.26, 0.25]);
      P.b(V, 0, 0.78, 0, 1.36, 0.04, 0.54, 'marble', 0xf4f0ea, [0.34, 0.04, 0.27]);
      for (let i = 0; i < 3; i++) P.b(V, -0.4 + i * 0.4, 0.5, 0.255, 0.1, 0.03, 0.02, 'gold', GOLD, 1);
      P.b(V, 0, 0.82, -0.22, 1.2, 1.2, 0.06, 'gold', GOLD, [0.3, 0.3, 0.06]);
      const M = K.body('ht_mirror', { shatter: true, stick: true, once: 'glass_big' }); P.b(M, 0, 0.88, -0.18, 1.06, 1.06, 0.012, 'chrome', 0xdce6ee, [0.11, 0.11, 0.012]);
      for (let i = 0; i < 5; i++) { const Bt = K.body('ht_perfume', { snd: 'bottle_break' }); P.b(Bt, -0.5 + i * 0.25, 0.82, 0.08, 0.08, 0.12 + (i % 2) * 0.06, 0.08, 'bottle', [0xe8a0c0, 0xa0d0f0, 0xf0d080, 0xc0a0e8, 0xa0e0b0][i], 1); }
    },
    // ひじかけ いす(布)
    ht_armchair(K, P, o) {
      const A = K.body('ht_armchair', { snd: 'soft' }), c = o.c || 0x6a2a3a;
      P.b(A, 0, 0, 0, 0.8, 0.42, 0.8, 'fabric', c, [0.27, 0.21, 0.27]);
      P.b(A, 0, 0.42, -0.32, 0.8, 0.5, 0.16, 'fabric', c, [0.27, 0.25, 0.16]);
      for (const s of [-1, 1]) P.b(A, s * 0.33, 0.42, 0.06, 0.14, 0.22, 0.6, 'fabric', c, [0.14, 0.22, 0.3]);
      P.b(A, 0, 0.42, 0.06, 0.52, 0.1, 0.6, 'fabric', 0xe8d8b8, [0.26, 0.1, 0.3]);
    },
    // ---- 採点8回目: プール・スイートの 小物 ----
    // プールの はしご(銀の 手すり2本・段)。プールの ふちに かける
    ht_ladder(K, P) {
      const L = K.body('ht_ladder', { snd: 'metal' });
      for (const s of [-1, 1]) { P.b(L, s * 0.22, 0, 0, 0.05, 0.95, 0.05, 'chrome', 0xd8dce0, [0.05, 0.32, 0.05]); P.b(L, s * 0.22, 0.92, 0.1, 0.05, 0.05, 0.25, 'chrome', 0xd8dce0, 1); }
      for (let i = 0; i < 3; i++) P.b(L, 0, 0.15 + i * 0.2, 0.0, 0.42, 0.03, 0.08, 'chrome', 0xc8ccd0, 1);
    },
    // ビート板の 山(色とりどりの 板を 積む)と ビーチボール
    ht_kickboards(K, P) {
      const cs = [0x3a8ad8, 0xe8c040, 0xe84a3a, 0x3ab86a, 0xf4f0e8];
      for (let i = 0; i < 6; i++) { const B = K.body('ht_kickboard', { snd: 'plastic' }); P.b(B, (i % 2) * 0.03, i * 0.05, 0, 0.42, 0.05, 0.6, 'plastic', cs[i % 5], [0.21, 0.05, 0.3]); }
      const Bl = K.body('ht_beachball', { snd: 'soft' }); for (let i = 0; i < 4; i++) { const t = -1 + (i + 0.5) / 2, r = 0.15 * Math.sqrt(1 - t * t) * 1.05; for (let j = 0; j < 3; j++) P.b(Bl, 0.5, i * 0.075, -0.15 + j * 0.1, 2 * r, 0.077, 0.1, 'plastic', [0xe84a3a, 0xf4f0e8, 0x3a8ad8][(i + j) % 3], 1); }
    },
    // 天井から つるす 三角の 旗の ひも(プールの 上を 横切る)
    ht_flags(K, P, o) {
      const F = K.body('ht_flags', { stick: true, snd: 'soft' }), L = o.len || 7, top = o.top || 4.0, cs = [0xe84a3a, 0xf4f0e8, 0x3a8ad8, 0xe8c040, 0x3ab86a];
      for (const z of [-L / 2, L / 2]) P.b(F, 0, top - 0.64, z, 0.03, 0.72, 0.03, 'metal', 0x9aa0a6, 1);
      P.b(F, 0, top - 0.63, 0, 0.03, 0.03, L + 0.03, 'fabric', 0xf4f0e8, [0.03, 0.03, 0.5]);
      for (let i = 0; i < Math.floor(L / 0.4); i++) { const z = -L / 2 + 0.3 + i * 0.4; for (let k = 0; k < 3; k++) P.b(F, 0, top - 0.618 - k * 0.058 - 0.07, z, 0.024, 0.07, 0.26 - k * 0.08, 'fabric', cs[i % 5], 1); }
    },
    // ベッドの 足もとの ベンチ(布の 座面・金の 脚)
    ht_bench(K, P) {
      const B = K.body('ht_bench', { snd: 'soft' });
      for (const [x, z] of [[-0.6, -0.16], [0.6, -0.16], [-0.6, 0.16], [0.6, 0.16]]) P.b(B, x, 0, z, 0.05, 0.3, 0.05, 'gold', GOLD, 1);
      P.b(B, 0, 0.3, 0, 1.4, 0.14, 0.42, 'fabric', 0x8a2a3a, [0.35, 0.14, 0.21]);
      for (let i = 0; i < 3; i++) P.b(B, -0.45 + i * 0.45, 0.44, 0, 0.04, 0.01, 0.04, 'gold', GOLD, 1);   // ボタン
    },
    // 氷の バケツの 台(シャンパンの びん・グラス2つ)
    ht_iceBucket(K, P) {
      const S = K.body('ht_bucketstand', { snd: 'metal' });
      P.b(S, 0, 0, 0, 0.3, 0.03, 0.3, 'gold', GOLD, 1); P.b(S, 0, 0.03, 0, 0.04, 0.62, 0.04, 'gold', GOLD, [0.04, 0.31, 0.04]);
      const Bk = K.body('ht_bucket', { snd: 'metal' }); disk(K, P, Bk, 0, 0.64, 0, 0.14, 0.26, 'chrome', 0xd8dce0);
      const Bt = K.body('ht_champ', { snd: 'bottle_break' }); P.b(Bt, 0.02, 0.88, 0, 0.08, 0.24, 0.08, 'bottle', 0x1e3a22, 1); P.b(Bt, 0.02, 1.11, 0, 0.035, 0.1, 0.035, 'gold', GOLD, 1);
      const T = K.body('ht_sidetable', { snd: 'wood' }); P.b(T, 0.45, 0, 0, 0.36, 0.55, 0.36, 'wood', DARKWOOD, [0.18, 0.275, 0.18]); P.b(T, 0.45, 0.55, 0, 0.4, 0.03, 0.4, 'marble', 0xf4f0ea, 1);
      for (let i = 0; i < 2; i++) { const G = K.body('ht_flute', { shatter: true }); P.b(G, 0.38 + i * 0.14, 0.58, 0.05, 0.05, 0.2, 0.05, 'glass', 0xf0f4f8, 1); }
    },
    // 宴会場の 給仕の ワゴン(2段・銀の ふた2つ・白い クロス)。前 = +z
    ht_wagon(K, P) {
      const W = K.body('ht_wagon', { snd: 'metal' });
      for (const x of [-0.4, 0.4]) for (const z of [-0.22, 0.22]) { P.b(W, x, 0, z, 0.06, 0.08, 0.06, 'rubber', 0x1a1a1c, 1); P.b(W, x, 0.08, z, 0.03, 0.74, 0.03, 'gold', GOLD, [0.03, 0.37, 0.03]); }
      P.b(W, 0, 0.3, 0, 0.88, 0.03, 0.5, 'wood', DARKWOOD, [0.44, 0.03, 0.25]);
      P.b(W, 0, 0.8, 0, 0.92, 0.04, 0.54, 'wood', DARKWOOD, [0.46, 0.04, 0.27]);
      P.b(W, 0, 0.62, 0.27, 0.92, 0.2, 0.01, 'fabric', 0xf6f2ea, [0.46, 0.2, 0.01]);   // 前に たれる クロス
      P.b(W, 0, 0.62, -0.27, 0.92, 0.2, 0.01, 'fabric', 0xf6f2ea, [0.46, 0.2, 0.01]);
      for (const x of [-0.22, 0.22]) { const D = K.body('ht_cloche', { snd: 'metal' }); P.b(D, x, 0.84, 0, 0.36, 0.015, 0.36, 'ceramic', 0xffffff, 1); P.b(D, x, 0.855, 0, 0.28, 0.12, 0.28, 'chrome', 0xd8dce0, 1); P.b(D, x, 0.975, 0, 0.18, 0.05, 0.18, 'chrome', 0xe4e8ec, 1); P.b(D, x, 1.025, 0, 0.05, 0.04, 0.05, 'gold', GOLD, 1); }
      const B = K.body('ht_wagonbtl', { snd: 'bottle_break' }); for (let i = 0; i < 3; i++) P.b(B, -0.25 + i * 0.25, 0.33, 0, 0.08, 0.26, 0.08, 'bottle', [0x1e3a22, 0x5a1a22, 0x2a4a3a][i], 1);
    },
    // 贈り物の 箱の山(白・金・赤の 箱にリボン)
    ht_gifts(K, P) {
      const L = [[0, 0, 0, 0.5, 0.32, 0.42, 0xf6f2ea, 0xc8343a], [0.02, 0.32, 0.02, 0.36, 0.26, 0.32, 0xd4a640, 0xffffff], [0.0, 0.58, 0.0, 0.22, 0.18, 0.2, 0xc8343a, 0xd4a640], [0.45, 0, -0.08, 0.3, 0.24, 0.3, 0x2a4a8a, 0xd4a640]];
      for (const [x, y, z, w, h, d, c, r] of L) { const G = K.body('ht_gift', { snd: 'paper' }); P.b(G, x, y, z, w, h, d, 'paper', c, w > 0.4 ? [0.25, h, 0.21] : 1); P.b(G, x, y + h - 0.004, z, 0.05, 0.016, d + 0.01, 'fabric', r, 1); P.b(G, x, y + h - 0.004, z, w + 0.01, 0.016, 0.05, 'fabric', r, 1); P.b(G, x, y + h + 0.008, z, 0.1, 0.05, 0.06, 'fabric', r, 1); }
    },
    // 花の 台(金の 細い台・上に 丸い 花の かたまり)
    ht_flowerStand(K, P, o) {
      const S = K.body('ht_fstand', { snd: 'gold_clang' });
      P.b(S, 0, 0, 0, 0.36, 0.04, 0.36, 'gold', GOLD, 1); P.b(S, 0, 0.04, 0, 0.06, 1.1, 0.06, 'gold', GOLD, [0.06, 0.37, 0.06]); P.b(S, 0, 1.14, 0, 0.3, 0.04, 0.3, 'gold', GOLD, 1);
      const F = K.body('ht_fball', { snd: 'soft' }), FC = o.fl || [0xf4c8d4, 0xffffff, 0xe85a7a, 0xf8e0a8];
      P.b(F, 0, 1.18, 0, 0.16, 0.14, 0.16, 'ceramic', 0xf6f2ea, 1);
      P.b(F, 0, 1.32, 0, 0.5, 0.16, 0.5, 'fabric', 0x3a6a34, 1); P.b(F, 0, 1.48, 0, 0.36, 0.12, 0.36, 'fabric', 0x3a6a34, 1);
      for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI * 2, r = k < 8 ? 0.2 : 0; P.b(F, Math.cos(a) * r, k < 8 ? 1.42 : 1.6, Math.sin(a) * r, 0.16, 0.14, 0.16, 'fabric', FC[k % FC.length], 1); }
    },
    // じゅうたん(数えない)
    ht_rug(K, P, o) {
      const R = K.body('ht_rug', { cnt: false }), w = o.w || 2.6, d = o.d || 2.0;
      P.b(R, 0, 0, 0, w, 0.015, d, 'carpet', 0xd8c49a, [0.45, 0.015, 0.45]);
      P.b(R, 0, 0.015, 0, w - 0.2, 0.004, d - 0.2, 'carpet', 0x6a2a3a, [0.45, 0.004, 0.45]);
      P.b(R, 0, 0.019, 0, w - 0.5, 0.004, d - 0.5, 'carpet', 0xb89a6a, [0.45, 0.004, 0.45]);
    },
  },
  areas: [
    // ---- エリア1: ロビー ----
    { time: 33,   // 採点11回目: 数える物を へらしたので 40→33秒
      goal: { text: 'ロビーを こわせ', target: 'シャンデリアと噴水', items: 0.75 },   // 採点11回目: slow で 25〜33秒と 長いので 8個中 6個で 次へ
      room: { x0: -4, x1: 4, zf: 0.5, zb: -13, h: 5.0, wall: 0xd8ccb8, wallMat: 'marble', baseColor: 0x2a2220, skip: ['L'],
        windowsB: [[-3.5, -0.45], [0.45, 3.5]], winY: [0.2, 4.4], glass: 0xc8dce8,
        floor: { mat: 'marble', colors: [0xece4d6, 0x2a2624], tile: 0.75 },
        pillarX: [-1.9, 1.9], pillarZ: [-3.5, -8.6], pillarMat: 'plaster', pillarColor: CREAM,   // 柱の中身は しっくい(大理石より もろい。柱を折って 天井を落とせる)
        pillarSize: 0.5,
        beamColor: 0xd8ccb4, ceilColor: 0xe8dcc0, ceilMat: 'ceil', lamps: 'none' },
      items: [
        ['ht_floor', 0, 0, 0, { px: [-1.9, 1.9], pz: [-3.5, -8.6], top: 4.65, free: true }],
        ['ht_coffer', 0, 0, 0, { y: 4.9, js: [-1.3, -4.3, -5.8, -8.8, -10.3], free: true }],
        // まん中: 噴水の台と その上のシャンデリア
        ['ht_fountain', 0, -7.3, 0, { target: 0.2 }],   // 採点11回目: slow で さいごに のこりやすいので 0.25→0.2
        ['ht_chandelier', 0, -7.3, 0, { top: 4.9, target: 0.35 }],
        ['ht_chandelier', 0, -2.8, 0, { top: 4.9, chain: 0.2, rings: [0.7, 0.45], free: true }], ['ht_chandelier', 0, -11.8, 0, { top: 4.9, chain: 0.55, rings: [0.7, 0.5, 0.3], free: true }],
        ['ht_portal', 0, -10.7, 0, { hw: 1.4, h: 3.2 }],
        // つきあたり: 回転ドア(ガラスの壁の前)
        ['ht_revolving', 0, -11.75, 0, { free: true }],
        // 右: 受付 / 左: ソファ
        ['ht_reception', 2.55, -10.2, 0, { w: 2.6 }],
        ['ht_sofa', -2.9, -5.6, 1, { w: 2.0, color: 0x2a3a5a }], ['ht_coffee', -1.9, -5.6, 1, { w: 1.0, free: true }],
        ['ht_sofa', -2.6, -10.0, 1, { w: 2.0, free: true }], ['ht_coffee', -1.6, -10.0, 1, { w: 1.1, free: true }], ['ht_sofa', -0.75, -10.0, 3, { w: 1.4, color: 0x2a3a5a, free: true }],
        // 大きな花びん(手前と柱の間)・荷物のカート
        ['ht_bigvase', -1.15, -3.0, 0, { c: 0xe8e2d4, free: true }], ['ht_bigvase', 1.15, -3.0, 0, { c: 0x2a4a7a, free: true }],   // 手前で 小さく 当てにくいので 数えない
        ['ht_planter', -1.2, -4.15, 0], ['ht_planter', 1.2, -4.35, 0, { c: 0x2a2624 }],
        ['ht_floorlamp', -3.55, -8.7, 0, { free: true }], ['ht_floorlamp', -3.55, -11.3, 0, { free: true }],
        ['ht_bigvase', -1.75, -11.7, 0, { c: 0x2a4a3a, free: true }],
        ['ht_cart', 1.45, -5.4, 0, { free: true }],   // 採点11回目: 手前の シャンデリアと カートは 弾が とどきにくいので 数えない
        // 赤いじゅうたんの両側の ロープの柵
        ['ht_stanchions', -0.98, 0, 0, { n: 3, z0: -1.0, z1: -2.4, free: true }], ['ht_stanchions', 0.98, 0, 0, { n: 3, z0: -1.0, z1: -2.4, free: true }],
      ] },
    // ---- エリア2: 宴会場(左の壁が はじけて 左を向く) ----
    { time: 17, camera: { pos: [-5.6, 1.7, -6.25], look: [-15.5, 1.4, -6.25] }, moveTime: 2.0,
      spot: { pos: [-5.0, 4.6, -6.25], target: [-12.5, 0.8, -6.25], power: 70 },
      hint: '宴会場だ! ケーキと グラスの塔を こわせ',
      goal: { text: '宴会場を こわせ', target: 'ケーキとグラスの塔' },
      wall: { x: -4.15, z: -6.25, rot: 1, w: 13.5, h: 5.25, color: 0xd8ccb8, mat: 'marble' },
      room: { x0: -15.5, x1: -4, zf: 0.5, zb: -13, h: 5.0, wall: 0xe8d8b8, baseColor: 0x3a2418, skip: ['R'],
        floor: { mat: 'carpet', colors: [0x6a1a22, 0x5c161e], tile: 0.5 },
        pillarX: [-13.8, -5.6], pillarZ: [-0.2, -12.3], pillarMat: 'plaster', pillarColor: CREAM, pillarSize: 0.5,
        beamColor: 0xd8ccb4, ceilColor: 0xeee2c8, ceilMat: 'ceil', lamps: 'none' },
      items: [
        ['ht_stage', -15.5, -6.25, 1, { w: 4.6 }],
        ['ht_cake', -10.4, -5.1, 1, { target: 0.4 }],
        ['ht_champagne', -10.4, -7.4, 1, { target: 0.35 }],
        ['ht_rtable', -7.2, -4.2, 0, { skip: ['+z'] }], ['ht_rtable', -7.2, -8.3, 0, { skip: ['-z'], nap: 0x2a4a8a, fl: [0xffffff, 0xd8e8ff, 0xf8e0a8] }],
        ['ht_rtable', -12.9, -3.3, 0, { skip: ['+z'] }], ['ht_rtable', -12.9, -9.2, 0, { skip: ['-z'], nap: 0x2a4a8a }],
        ['ht_rtable', -10.0, -1.8, 0, { free: true }],   // 奥(z -10.7)の 見えない テーブルは やめて、かたまりを 足した物の 分へ
        ['ht_chandelier', -10.6, -5.8, 0, { top: 4.9, chain: 0.7, rings: [1.0, 0.75, 0.5, 0.3] }],
        // 数える物を足す(すぐ終わらないように): 手前に 給仕のワゴンと 贈り物の山・まん中に 氷のバケツ・ステージの前に 花の台2つ
        ['ht_wagon', -8.75, -5.4, 1], ['ht_gifts', -8.6, -7.05, 1], ['ht_iceBucket', -9.6, -6.35, 1],
        ['ht_iceBucket', -11.6, -5.35, 1],   // 採点10回目: 速い人で 4.8秒だったので 氷のバケツを もう1つ(11回目: 数えられて いなかったので ステージ寄りへ)
        ['ht_gifts', -11.5, -6.25, 1], ['ht_flowerStand', -8.2, -6.25, 0, { fl: [0xffffff, 0xf4c8d4, 0xf8e0a8] }],   // 採点11回目: 速い人で 3.7秒だったので まん中に 数える物を 4つ
        ['ht_iceBucket', -11.6, -7.15, 1], ['ht_wagon', -11.9, -4.3, 1],
        ['ht_bench', -13.05, -6.25, 1], ['ht_flowerStand', -12.6, -5.6, 0], ['ht_flowerStand', -12.6, -6.9, 0, { fl: [0xffffff, 0xf8e0a8, 0xd8e8ff, 0xf4c8d4] }],
      ] },
    // ---- エリア3: ホテルのバー(右を向く) ----
    { time: 22, camera: { pos: [-9.75, 1.66, -2.4], look: [-9.75, 1.45, 8.5] }, moveTime: 2.0,
      spot: { pos: [-9.75, 3.3, 1.0], target: [-9.75, 1.0, 5.0], power: 140,
        points: [{ pos: [-9.75, 2.9, 4.4], color: '#ffd8a8', power: 22, distance: 10 }] },   // バーは 暗いので 明るく(こわれる様子が 見えるように)
      hint: 'バーだ! 光るボトルの塔を こわせ',
      goal: { text: 'バーを こわせ', target: 'ボトルの塔' },
      wall: { x: -9.75, z: 0.65, w: 11.5, h: 5.25, color: 0xe8d8b8 },
      room: { x0: -15.5, x1: -4, zf: 8.5, zb: 0.5, h: 3.6, wall: 0x1a2a2a, baseColor: 0x0e0a08, skip: ['B', 'R'], front: true,
        windowsF: [[-14.6, -4.9]], winY: [0.45, 3.2], glass: 0x9ab0c8,
        floor: { mat: 'wood', colors: [0x3a2418, 0x32200f], tile: 0.5 },
        pillarX: [-15.0, -4.5], pillarZ: [1.0, 8.0], pillarColor: 0x1a2a2a, pillarSize: 0.4,
        beamColor: 0x1a1410, ceilColor: 0x14100c, ceilMat: 'wood', lamps: 'none' },
      items: [
        ['ht_skyline', -9.75, 8.8, 2, { w: 10, free: true }],
        ['ht_bottletower', -9.75, 5.6, 2, { w: 2.6, target: 0.4 }],
        ['ht_barcounter', -9.75, 4.0, 2, { w: 3.6 }],
        ['ht_barstool', -11.0, 3.05, 2], ['ht_barstool', -10.15, 3.05, 2, { c: 0x2a1a3a }], ['ht_barstool', -9.3, 3.05, 2], ['ht_barstool', -8.45, 3.05, 2, { c: 0x2a1a3a }],
        ['ht_piano', -12.3, 6.4, 1],
        ['ht_lounge', -7.3, 6.6, 2, { c: 0x1e4a3a, tx: -0.75 }], ['ht_lounge', -6.0, 6.6, 2, { c: 0x4a1e2a, tx: 0.75, free: true }],
        ['ht_globe', -10.75, 3.7, 0, { top: 3.5, len: 0.9 }], ['ht_globe', -8.75, 3.7, 0, { top: 3.5, len: 0.9 }],
        // 手前の 床に 低い机と 氷のバケツ・大きな花びん(数える物を足す)
        ['ht_coffee', -9.85, 1.6, 0, { w: 1.1 }], ['ht_iceBucket', -8.75, 1.9, 0], ['ht_bigvase', -11.0, 1.75, 0, { c: 0x2a1a3a }],
      ] },
    // ---- エリア4: 屋内プール(バーの 左の壁の向こう)----
    { time: 23, camera: { pos: [-6.0, 1.66, 4.65], look: [4.0, 1.1, 4.65] }, moveTime: 2.0,
      spot: { pos: [-0.5, 3.6, 4.65], target: [2.4, 0.3, 4.65], power: 90,
        points: [{ pos: [0.5, 3.0, 4.65], color: '#bfeaff', power: 14, distance: 10 }] },
      hint: 'プールだ! すべり台を こわせ',
      goal: { text: 'プールを こわせ', target: 'すべり台と飛びこみ台' },
      wall: { x: -3.85, z: 4.5, rot: 1, w: 8.0, h: 4.25, color: 0x1a2a2a },
      room: { x0: -4, x1: 4, zf: 8.5, zb: 0.8, h: 4.0, wall: 0xe8f0f2, wallMat: 'ceramic', baseColor: 0x2a6ab8, skip: ['L', 'R'], front: true,
        floor: { mat: 'ceramic', colors: [0xe8f0f2, 0xd0e4ea], tile: 0.6 },
        pillarX: [-2.8, 1.0], pillarZ: [1.3, 8.0], pillarMat: 'plaster', pillarColor: 0xf0f4f4, pillarSize: 0.45,
        beamColor: 0xe0e8ea, ceilColor: 0xdce8ee, lampX: [-1.0, 2.0], lampZ: [2.6, 6.6], lampColor: 0xe8f8ff },
      items: [
        ['ht_pool', 0.2, 4.65, 0, { w: 4.0, d: 2.8 }],
        ['ht_slide', 3.15, 2.55, 0, { h: 2.2, ex: -1.1, ez: 1.55, target: 0.3 }],
        ['ht_diving', 3.15, 5.25, 0, { len: 1.8, target: 0.35 }],
        ['ht_lounger', 2.75, 7.15, 0, { c: 0x3a8ad8 }], ['ht_lounger', 3.55, 7.15, 0, { c: 0xe8c040 }],
        ['ht_umbrella', 3.15, 6.0, 0, { h: 2.3 }],
        ['ht_palm', 3.6, 4.05, 0], ['ht_palm', -2.9, 2.2, 0, { free: true }],
        ['ht_buoy', 3.98, 4.0, 3, { by: 2.6 }], ['ht_towels', 3.7, 1.55, 3],
        // 手前の 寝いす2台は 画面を ふさぐので やめて、低い ビート板の山・はしご・天井の 旗
        ['ht_kickboards', -2.75, 3.95, 1], ['ht_ladder', -1.95, 5.35, 1],
        ['ht_kickboards', -2.75, 5.65, 1],   // 採点10回目: 速い人で 4.3秒だったので ビート板の山と 赤い寝いすを 数える物に
        ['ht_flags', -0.6, 4.65, 0, { len: 7.4, top: 4.0, free: true }], ['ht_flags', 2.0, 4.65, 0, { len: 7.4, top: 4.0, free: true }],
        ['ht_lounger', -0.5, 7.3, 1, { c: 0xe84a3a }], ['ht_lounger', -0.5, 2.05, 1, { c: 0x3a8ad8, free: true }],
        ['ht_kickboards', 1.5, 7.3, 0], ['ht_kickboards', 1.6, 2.05, 0],   // 採点12回目: 速い人で 4.7秒だったので ビート板の山を もう2つ
      ] },
    // ---- エリア5: スイートルーム(プールの 奥の壁の向こう・さいご)----
    { time: 24, camera: { pos: [1.6, 1.66, 4.65], look: [12, 1.25, 4.65] }, moveTime: 2.0,
      spot: { pos: [7.5, 3.6, 4.65], target: [10.0, 0.4, 4.65], power: 90,
        points: [{ pos: [8.5, 3.0, 4.65], color: '#ffd8a8', power: 14, distance: 10 }] },
      hint: 'スイートルームだ! ベッドと バスタブを こわせ',
      goal: { text: 'スイートを こわせ', target: 'ベッドとバスタブ' },
      wall: { x: 4.15, z: 4.65, rot: 1, w: 7.7, h: 4.25, color: 0xe8f0f2 },
      room: { x0: 4, x1: 12, zf: 8.5, zb: 0.8, h: 4.0, wall: 0x4a3a46, wallMat: 'plaster', baseColor: 0x1a1014, skip: ['L'], front: true,
        windowsR: [[1.3, 2.9], [6.4, 8.0]], winY: [0.6, 3.2], glass: 0x9ab0c8,
        floor: { mat: 'carpet', colors: [0x4a2a2a, 0x422424], tile: 0.5 },
        pillarX: [5.0, 11.4], pillarZ: [1.3, 8.0], pillarMat: 'plaster', pillarColor: CREAM, pillarSize: 0.45,
        beamColor: 0xd8ccb4, ceilColor: 0xe8dcc0, ceilMat: 'ceil', lamps: 'none' },
      items: [
        ['ht_bed', 10.75, 4.65, 3, { target: 0.18 }],
        ['ht_tub', 8.0, 3.2, 0, { target: 0.25 }],
        ['ht_vanity', 8.4, 6.7, 3],
        ['ht_chandelier', 8.6, 4.65, 0, { top: 4.0, chain: 0.35, rings: [0.7, 0.5, 0.3] }],
        // 手前の いす2つは 画面を ふさぐので 右へ(バスタブを かくさない)。まん中は 低い 机と じゅうたん
        ['ht_rug', 7.2, 4.65, 1, { w: 2.4, d: 1.9 }],
        ['ht_armchair', 6.3, 6.15, 2], ['ht_armchair', 7.3, 6.2, 2, { c: 0x2a3a5a }], ['ht_coffee', 7.2, 4.65, 1, { w: 0.9 }],
        ['ht_bench', 9.25, 4.65, 1], ['ht_iceBucket', 9.6, 6.6, 3],
        ['ht_floorlamp', 11.5, 2.9, 0], ['ht_floorlamp', 11.5, 6.4, 0],
        ['ht_bigvase', 9.3, 7.6, 0, { c: 0x2a4a7a }], ['ht_bigvase', 9.4, 1.7, 0, { c: 0xe8e2d4 }],
      ] },
  ],
};
