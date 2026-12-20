// 5面「ホテルのロビー」(v2)。夜。大理石の床と柱、まん中に 大きなシャンデリアと噴水の台。
//   つきあたりは ガラスの入口と回転ドア(外は夜の町)。右に受付、左にグランドピアノとソファ。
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
function sphere(r, n, c) { const a = []; for (let i = 0; i < n; i++) { const t = -1 + (i + 0.5) * 2 / n; a.push([r * Math.sqrt(1 - t * t) * 1.02, 2 * r / n, c]); } return a; }

export default {
  id: 'v2-hotel', no: 5,
  title: 'ホテルのロビー', sub: '大理石と シャンデリア',
  color: '#7a6a3a', time: 60, hp: 1.24, backdrop: 'night',
  camera: { pos: [0, 1.66, 0.2], look: [0, 2.5, -12] },
  light: { sky: '#ffe2b8', ground: '#5a4636', skyPower: 0.5, sunPower: 0.0, bg: '#06070c',
    points: [{ pos: [0, 3.1, -7.3], color: '#ffd098', power: 11, distance: 11 }, { pos: [0, 3.0, -2.8], color: '#ffe0b0', power: 5, distance: 8 }] },
  spot: { pos: [0, 4.6, -3.5], target: [0, 0.6, -8.5], power: 60, angle: 1.0 },
  blast: 0.62,
  bgm: { tempo: 84, key: 'Eb', mood: 'elegant' },
  room: { x0: -4, x1: 4, zf: 0.5, zb: -13, h: 5.0, wall: 0xd8ccb8, wallMat: 'marble', baseColor: 0x2a2220,
    windowsB: [[-3.5, -0.45], [0.45, 3.5]], winY: [0.2, 4.4], glass: 0xc8dce8,
    floor: { mat: 'marble', colors: [0xece4d6, 0x2a2624], tile: 0.75 },
    pillarX: [-1.9, 1.9], pillarZ: [-3.5, -8.6], pillarMat: 'plaster', pillarColor: CREAM,   // 柱の中身は しっくい(大理石より もろい。柱を折って 天井を落とせる)
    pillarSize: 0.5,
    beamColor: 0xd8ccb4, ceilColor: 0xe8dcc0, ceilMat: 'ceil', lamps: 'none' },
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
        const G1 = K.body('ht_doorwing', { shatter: true, stick: true }); P.b(G1, s * 0.55, 0.06, 0, 1.0, 2.44, 0.03, 'glass', 0xd0e4ee, 9);
        const G2 = K.body('ht_doorwing', { shatter: true, stick: true }); P.b(G2, 0, 0.06, s * 0.55, 0.03, 2.44, 1.0, 'glass', 0xd0e4ee, 9);
        // まわりの囲い(左右の曲がったガラスを 3枚ずつで)
        for (const [dz, w] of [[-0.75, 0.5], [0, 0.8], [0.75, 0.5]]) {
          const G = K.body('ht_drum', { shatter: true, stick: true });
          P.b(G, s * (Math.abs(dz) > 0.1 ? 0.95 : 1.12), 0.06, dz, 0.04, 2.44, w, 'glass', 0xc0d8e6, 9);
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
  },
  items: [
    ['ht_floor', 0, 0, 0, { px: [-1.9, 1.9], pz: [-3.5, -8.6], top: 4.65 }],
    ['ht_coffer', 0, 0, 0, { y: 4.9, js: [-1.3, -4.3, -5.8, -8.8, -10.3] }],
    // まん中: 噴水の台と その上のシャンデリア
    ['ht_fountain', 0, -7.3, 0],
    ['ht_chandelier', 0, -7.3, 0, { top: 4.9 }],
    ['ht_chandelier', 0, -2.8, 0, { top: 4.9, chain: 0.7, rings: [0.8, 0.55, 0.3] }], ['ht_chandelier', 0, -11.8, 0, { top: 4.9, chain: 0.55, rings: [0.7, 0.5, 0.3] }],
    ['ht_portal', 0, -10.7, 0, { hw: 1.4, h: 3.2 }],
    // つきあたり: 回転ドア(ガラスの壁の前)
    ['ht_revolving', 0, -11.75, 0],
    // 右: 受付 / 左: ピアノとソファ
    ['ht_reception', 2.55, -10.2, 0, { w: 2.6 }],
    ['ht_piano', -2.35, -5.4, 1],
    ['ht_sofa', -2.6, -10.0, 1, { w: 2.0 }], ['ht_coffee', -1.6, -10.0, 1, { w: 1.1 }], ['ht_sofa', -0.75, -10.0, 3, { w: 1.4, color: 0x2a3a5a }],
    // 大きな花びん(手前と柱の間)・荷物のカート
    ['ht_bigvase', -1.15, -3.0, 0, { c: 0xe8e2d4 }], ['ht_bigvase', 1.15, -3.0, 0, { c: 0x2a4a7a }],
    ['ht_planter', -1.2, -4.15, 0], ['ht_planter', 1.2, -4.35, 0, { c: 0x2a2624 }],
    ['ht_floorlamp', -3.55, -8.7, 0], ['ht_floorlamp', -3.55, -11.3, 0],
    ['ht_bigvase', -1.75, -11.7, 0, { c: 0x2a4a3a }],
    ['ht_cart', 1.45, -5.4, 0],
    // 赤いじゅうたんの両側の ロープの柵
    ['ht_stanchions', -0.98, 0, 0, { n: 3, z0: -1.0, z1: -2.4 }], ['ht_stanchions', 0.98, 0, 0, { n: 3, z0: -1.0, z1: -2.4 }],
  ],
};
