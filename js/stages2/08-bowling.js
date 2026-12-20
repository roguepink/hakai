// 8面「ボウリング場」(v2)。夜の光るボウリング(レーンのふちが光る)。
//   エリア制: レーン → 奥の ピンを並べる機械の裏 → 横の ゲームコーナー(クレーンゲーム・メダル)
//   カメラは レーンの中ほど(助走の先)に立ち、つきあたりの ピンと 機械を 大きく見る。
//   手前から: 3本のレーン(木の板・光るふち)→ ピンの台と 10本ずつのピン → ピンを取る機械(よこの鉄の板と 黄色いバー)
//   → その上の 光る飾りの壁(レーンごとに1枚。点数の画面・ネオン・ピンを照らす明かり)→ 奥のクッション
//   見せ場: 飾りの壁は 鉄の板(キックバック)の上に 乗っているだけ。板の上のはしを撃つと 両どなりの壁が 画面ごと 落ちてくる。
//   物の名前は bw_ で始める(ほかの面の物と ぶつからないように)
const LANES = [-1.8, 0, 1.8], FOUL = -3.6, DECK = -9.6, END = -11.1, FY = 1.58, FTOP = 3.42;   // FY = ピンの上の 箱の下(高くして レーンを 大きく見せる)
const pickc = (a, i) => a[((i % a.length) + a.length) % a.length];
const NEON = [0xff3fa0, 0x3fe0ff, 0xffd040, 0x8a5cff];

// ピン(白い陶器・首に赤い帯)。1.4倍の大きさ。輪切りを 3本の帯で 丸く(点々に見せない)
function pin(K, P, x, z, y0) {
  const B = K.body('bw_pin', { snd: 'pins' });
  let y = y0 === undefined ? 0.06 : y0;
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
// 立てた円(x-y の面)/寝かせた円(x-z の面)= 八角形の板。3本の帯
function discV(K, P, B, cx, cy, cz, r, d, mat, col) {
  for (const [yc, bh, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, cy + yc * r - bh * r / 2, cz, w, bh * r + 0.002, d, mat, col, [w > 0.7 ? w / 2 : w, bh * r + 0.002, d]);
  }
}
function disk(K, P, B, cx, y0, cz, r, h, mat, col) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, [w > 0.7 ? w / 2 : w, h, bw * r + 0.002]);
  }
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
  color: '#2a3a6a', minLight: 0.45, hp: 1.42, backdrop: 'night',
  starTime: 15,
  camera: { pos: [0, 1.3, -6.0], look: [0, 1.05, -11.5], fov: 66 },   // レーンの上まで 前に出て ピンと 点数の板を 大きく(手前に ころがる ボール)
  light: { sky: '#7a7ac8', ground: '#3a2a5a', skyPower: 0.95, sunPower: 0.0, bg: '#06060e',
    points: [{ pos: [0, 2.2, -8.6], color: '#eef2ff', power: 16, distance: 7 }, { pos: [3.0, 2.6, -16.2], color: '#ffc8f0', power: 10, distance: 9 }] },
  spot: { pos: [0, 3.3, -5.6], target: [0, 0, -10.2], power: 75, angle: 0.95 },
  blast: 0.52,
  bgm: { tempo: 118, key: 'G', mood: 'groove' },
  props: {
    // レーン1本(木の板・ファウルライン・矢じるし・ピンの台・両側のみぞ・ピン10本)
    //   板は 'marble'(つやのある 塗った板)。木('wood')だと 撃ったときの 茶色い ほこりが レーンの上で 黒い丸いしみに 見えた
    // レーンの上を ころがる ボール(うすい 板を 重ねて 丸く見せる・少し まだら)。顔に 見える 穴は つけない
    bw_ball(K, P, o) {
      const B = K.body('bw_ball', { snd: 'metal' }), r = o.r || 0.12, y = 0.06, c = o.c || 0x2a3a9a, c2 = o.c2 || 0x4a5ac0, n = 7, h = 2 * r / n;
      for (let k = 0; k < n; k++) {
        const yc = -r + (k + 0.5) * h, w = 2 * Math.sqrt(Math.max(0, r * r - yc * yc)) * 0.98 + 0.02;
        P.b(B, 0, y + k * h - (k ? 0.012 : 0), 0, w, h + (k ? 0.012 : 0), w, 'paint', k % 3 === 1 ? c2 : c, 1);
        if (w > r) P.b(B, 0, y + k * h - (k ? 0.012 : 0), 0, w * 1.12, h + (k ? 0.012 : 0), w * 0.6, 'paint', c, 1);
      }
    },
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
      const w = 1.8, n = o.n, c = NEON[(n + 1) % 4], navy = 0x1a2050, yb = FY + 0.72;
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
    // ===== ピンを並べる機械の裏(エリア2) =====
    // 機械の うしろ姿(左右の赤い鉄の板・ピンを持ち上げる 大きな輪・上の回る台に 立ったピン・下のベルト・モーターの箱)
    bw_setterBack(K, P, o) {
      const R = 0x8a1c22, G = 0x5a5e66, w = 1.6;
      const F = K.body('bw_frame', { snd: 'metal', landSnd: 'rack_fall' });
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.04), 0, 0, 0.08, 2.5, 1.1, 'paint', R, [0.08, 0.42, 0.37]);
      for (const y of [0.9, 2.4]) P.b(F, 0, y, 0.45, w - 0.16, 0.1, 0.1, 'metal', G, [0.36, 0.1, 0.1]);
      P.b(F, 0, 2.4, -0.45, w - 0.16, 0.1, 0.1, 'metal', G, [0.36, 0.1, 0.1]);
      const B = K.body('bw_belt', { snd: 'soft' });
      P.b(B, 0, 0, 0.1, w - 0.16, 0.25, 0.9, 'metal', 0x2a2a30, [0.36, 0.25, 0.3]);
      P.b(B, 0, 0.25, 0.1, w - 0.2, 0.04, 0.86, 'rubber', 0x111114, [0.35, 0.04, 0.43]);
      // ピンを持ち上げる大きな輪(うしろの面)
      const W = K.body('bw_wheel', { stick: true, snd: 'metal', landSnd: 'rack_fall' });
      P.b(W, 0, 1.39, 0.55, w - 0.16, 0.08, 0.08, 'metal', 0x3a3c44, [0.36, 0.08, 0.08]);   // 軸
      discV(K, P, W, 0, 1.45, 0.58, 0.62, 0.06, 'metal', 0xb8bcc2);
      discV(K, P, W, 0, 1.45, 0.62, 0.42, 0.03, 'metal', 0x3a3c44);
      discV(K, P, W, 0, 1.45, 0.645, 0.12, 0.03, 'chrome', 0xd0d4da);
      for (const [dx, dy] of [[0, 0.36], [0.31, 0.18], [0.31, -0.18], [0, -0.36], [-0.31, -0.18], [-0.31, 0.18]]) P.b(W, dx, 1.45 + dy - 0.06, 0.6475, 0.14, 0.12, 0.025, 'ceramic', 0xf6f4f0, 1);   // 輪の中の ピン(横向き)
      // 上の 回る台(ピンが 立って 並ぶ)
      const T = K.body('bw_turret', { snd: 'metal', landSnd: 'rack_fall' });
      disk(K, P, T, 0, 2.5, 0, 0.62, 0.06, 'metal', 0x6a6e76);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2, x = Math.cos(a) * 0.42, z = Math.sin(a) * 0.42;
        P.b(T, x, 2.56, z, 0.09, 0.26, 0.09, 'ceramic', 0xf6f4f0, 1);
        P.b(T, x, 2.7, z, 0.095, 0.03, 0.095, 'ceramic', 0xc8202a, 1);
      }
      P.b(T, 0, 2.56, 0, 0.16, 0.3, 0.16, 'metal', 0x2a2a30, 1);
      // モーターの箱(光る ランプ)
      const M = K.body('bw_motor', { snd: 'metal' });
      P.b(M, -0.35, 0.29, 0.25, 0.4, 0.35, 0.35, 'metal', 0x3a5a8a, [0.2, 0.35, 0.35]);
      P.b(M, -0.45, 0.45, 0.4325, 0.05, 0.05, 0.015, 'led', 0x40ff80, 1);
      P.b(M, -0.3, 0.45, 0.4325, 0.05, 0.05, 0.015, 'led', 0xff4a3a, 1);
      P.b(M, -0.35, 0.33, 0.4325, 0.3, 0.04, 0.015, 'paper', 0xf0c020, 1);
    },
    // 予備のピンの棚(3段 × 6本)
    bw_pinrack(K, P, o) {
      const S = K.body('bw_rack', { snd: 'metal' }), w = 1.7, d = 0.45, m = 'metal', c = 0x4a4e58, ys = [0.05, 0.72], H = 1.36;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(S, sx * (w / 2 - 0.025), 0, sz * (d / 2 - 0.025), 0.05, H, 0.05, m, c, [0.05, 0.34, 0.05]);
      for (const y of ys) P.b(S, 0, y, 0, w, 0.04, d, m, 0x5a5e68, [w / 4, 0.04, d / 2]);
      P.b(S, 0, H - 0.04, 0, w, 0.04, d, m, 0x5a5e68, [w / 4, 0.04, d / 2]);
      ys.forEach((y) => { for (let i = 0; i < 5; i++) pin(K, P, -0.64 + i * 0.32, 0, y + 0.04); });
    },
    // 赤い工具ワゴン(引き出し+上に 道具)
    bw_toolcart(K, P, o) {
      const C = K.body('bw_cart', { snd: 'metal' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(C, sx * 0.3, 0, sz * 0.18, 0.08, 0.08, 0.08, 'rubber', 0x111114, 1);
      P.b(C, 0, 0.08, 0, 0.76, 0.82, 0.46, 'paint', 0xc0282a, [0.25, 0.27, 0.23]);
      for (let i = 0; i < 4; i++) { P.b(C, 0, 0.16 + i * 0.18, 0.2375, 0.66, 0.015, 0.015, 'chrome', 0xd0d4da, [0.33, 0.015, 0.015]); P.b(C, 0, 0.21 + i * 0.18, 0.2375, 0.2, 0.03, 0.015, 'chrome', 0xd0d4da, 1); }
      P.b(C, 0, 0.9, 0, 0.8, 0.03, 0.5, 'rubber', 0x1a1a1e, [0.4, 0.03, 0.25]);
      [[-0.2, 0.0, 0.3, 0.04, 0.06, 0xe8c040], [0.1, -0.08, 0.06, 0.06, 0.3, 0x2a5ab0], [0.25, 0.1, 0.18, 0.05, 0.05, 0x9aa0aa]].forEach(([x, z, w, h, d, col]) => { const T = K.body('bw_tool', { snd: 'metal' }); P.b(T, x, 0.93, z, w, h, d, 'metal', col, 1); });
    },
    // ドラム缶(油)
    bw_drum(K, P, o) {
      const D = K.body('bw_oildrum', { snd: 'barrel', landSnd: 'heavy_land' }), col = o.c || 0x2a5ab0;
      for (let i = 0; i < 4; i++) disk(K, P, D, 0, i * 0.22, 0, 0.28, 0.22, 'metal', i === 1 || i === 3 ? 0x2a2a30 : col);
      disk(K, P, D, 0, 0.88, 0, 0.27, 0.02, 'metal', 0x9aa0aa);
    },
    // 作業台(万力・部品の箱)
    bw_bench(K, P, o) {
      const B = K.body('bw_workbench', { snd: 'wood' }), w = o.w || 1.8;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(B, sx * (w / 2 - 0.05), 0, sz * 0.25, 0.07, 0.86, 0.07, 'metal', 0x4a4e58, [0.07, 0.29, 0.07]);
      P.b(B, 0, 0.3, 0, w - 0.1, 0.03, 0.5, 'metal', 0x4a4e58, [w / 4, 0.03, 0.25]);
      P.b(B, 0, 0.86, 0, w, 0.06, 0.6, 'wood', 0x8a6a42, [w / 5, 0.06, 0.3]);
      const V = K.body('bw_vise', { snd: 'metal' }); P.b(V, -w / 2 + 0.25, 0.92, 0.12, 0.2, 0.14, 0.22, 'paint', 0x2a5a3a, [0.2, 0.14, 0.22]);
      [[0.1, -0.1, 0xe87a20], [0.35, 0.05, 0x2a5ab0], [0.6, -0.12, 0xe8c040]].forEach(([x, z, col]) => { const X = K.body('bw_partbox', { snd: 'plastic' }); P.b(X, x, 0.92, z, 0.22, 0.12, 0.16, 'plastic', col, [0.22, 0.12, 0.16]); });
      const P2 = K.body('bw_spare', { snd: 'pins' }); P.b(P2, -0.3, 0.92, -0.05, 0.36, 0.1, 0.1, 'ceramic', 0xf6f4f0, [0.12, 0.1, 0.1]);   // 寝かせた ピン
    },
    // 天井から さげた 蛍光灯(1本)
    bw_tube(K, P, o) {
      const L = K.body('bw_tube', { stick: true, lamp: true, snd: 'glass_small' }), top = o.top || 3.3;
      for (const sx of [-1, 1]) P.b(L, sx * 0.5, top - 0.5, 0, 0.04, 0.5, 0.04, 'metal', 0x1a1a1e, 1);
      P.b(L, 0, top - 0.58, 0, 1.2, 0.08, 0.14, 'metal', 0x9aa0aa, [0.4, 0.08, 0.14]);
      P.b(L, 0, top - 0.62, 0, 1.1, 0.04, 0.08, 'lamp', 0xeef4ff, [0.37, 0.04, 0.08]);
    },
    // ===== ゲームコーナー(エリア3) =====
    // クレーンゲーム(ピンクの箱・ガラスの中に 色のぬいぐるみ玉・つり下がった つめ)。正面が +z
    bw_crane(K, P, o) {
      const pk = o.c || 0xff5aa0, C = K.body('bw_cranebase', { snd: 'plastic' });
      P.b(C, 0, 0, 0, 1.0, 0.9, 0.9, 'paint', pk, [0.25, 0.3, 0.3]);
      P.b(C, 0, 0.9, -0.43, 1.0, 1.0, 0.04, 'paint', 0x2a1a3a, [0.25, 0.25, 0.04]);
      P.b(C, 0, 0.78, 0.48, 0.96, 0.12, 0.12, 'plastic', 0x1a1a1e, [0.24, 0.12, 0.12]);
      P.b(C, -0.2, 0.9, 0.5, 0.04, 0.12, 0.04, 'chrome', 0xd0d4da, 1);
      P.b(C, -0.2, 1.02, 0.5, 0.08, 0.08, 0.08, 'plastic', 0xe82a3a, 1);
      P.b(C, 0.18, 0.9, 0.5, 0.1, 0.04, 0.1, 'plastic', 0x40ff80, 1);
      P.b(C, 0.22, 0.12, 0.4575, 0.32, 0.3, 0.015, 'plastic', 0x111114, 1);
      P.b(C, 0, 0.5, 0.4575, 0.8, 0.06, 0.015, 'led', 0x3fe0ff, [0.4, 0.06, 0.015]);
      // 中の ぬいぐるみの玉(山)
      const cols = [0xffd040, 0x3fb8ff, 0xff3fa0, 0x8a5cff, 0x40ffb0, 0xff7a3a, 0xf0ece2];
      let k = 0;
      [[0.9, [-0.33, -0.11, 0.11, 0.33], [-0.25, -0.02, 0.21]], [1.1, [-0.22, 0, 0.22], [-0.14, 0.1]], [1.3, [-0.15], [-0.05]]].forEach(([y, xs, zs]) => {
        for (const x of xs) for (const z of zs) { const B = K.body('bw_plush', { snd: 'soft', landSnd: 'soft' }); P.b(B, x, y, z, 0.2, 0.2, 0.2, 'fabric', cols[k++ % cols.length], 1); }
      });
      const G = K.body('bw_craneglass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, 0, 0.9, 0.439, 0.98, 1.0, 0.022, 'glass', 0xe0f0fa, [0.12, 0.12, 0.022]);
      for (const sx of [-1, 1]) P.b(G, sx * 0.489, 0.9, 0.0, 0.022, 1.0, 0.86, 'glass', 0xe0f0fa, [0.022, 0.12, 0.12]);
      const R = K.body('bw_craneroof', { snd: 'plastic', landSnd: 'heavy_land' });
      P.b(R, 0, 1.9, 0, 1.0, 0.32, 0.9, 'paint', pk, [0.25, 0.32, 0.3]);
      P.b(R, 0, 1.95, 0.4575, 0.9, 0.22, 0.015, 'lamp', 0xffe040, [0.3, 0.22, 0.015]);
      for (const x of [-0.3, 0, 0.3]) P.b(R, x, 2.0, 0.468, 0.12, 0.12, 0.012, 'neon', 0xff3fa0, 1);
      const W = K.body('bw_claw', { stick: true, snd: 'metal' });
      P.b(W, 0.12, 1.72, 0.0, 0.03, 0.18, 0.03, 'metal', 0x2a2a30, 1);
      P.b(W, 0.12, 1.6, 0.0, 0.14, 0.12, 0.14, 'chrome', 0xd0d4da, 1);
      for (const [dx, dz] of [[-0.07, 0], [0.07, 0], [0, 0.07]]) P.b(W, 0.12 + dx, 1.46, dz, 0.025, 0.15, 0.025, 'chrome', 0xd0d4da, 1);
    },
    // メダルゲーム(金の台・ガラスの中に メダルの山と 押す板・上に 回るランプ)。正面が +z
    bw_medal(K, P, o) {
      const C = K.body('bw_medalbase', { snd: 'metal' }), w = 1.4;
      P.b(C, 0, 0, 0, w, 0.85, 1.0, 'paint', 0x8a1c4a, [0.35, 0.28, 0.33]);
      P.b(C, 0, 0.1, 0.5075, w - 0.1, 0.05, 0.015, 'gold', 0xd8b040, [0.35, 0.05, 0.015]);
      P.b(C, 0, 0.6, 0.5075, w - 0.1, 0.05, 0.015, 'gold', 0xd8b040, [0.35, 0.05, 0.015]);
      P.b(C, 0, 0.75, 0.55, w - 0.2, 0.1, 0.1, 'chrome', 0xc8ccd2, [0.3, 0.1, 0.1]);   // 前の メダル受け
      for (let i = 0; i < 6; i++) P.b(C, -0.5 + i * 0.2, 0.85, 0.55, 0.12, 0.03, 0.06, 'gold', 0xf0c840, 1);
      // ガラスの中: 段々の台と メダルの山・押す板
      const In = K.body('bw_medalfield', { snd: 'gold_clang' });
      P.b(In, 0, 0.85, -0.1, w - 0.1, 0.12, 0.7, 'chrome', 0xb8bcc2, [0.33, 0.12, 0.35]);
      P.b(In, 0, 0.97, -0.3, w - 0.1, 0.1, 0.3, 'chrome', 0x9aa0aa, [0.33, 0.1, 0.3]);
      for (const [x, z, y, hh] of [[-0.4, 0.05, 0.97, 0.05], [0.0, 0.1, 0.97, 0.07], [0.4, 0.02, 0.97, 0.05], [-0.2, -0.3, 1.07, 0.06], [0.25, -0.32, 1.07, 0.08]]) P.b(In, x, y, z, 0.32, hh, 0.22, 'gold', 0xf0c840, [0.16, hh, 0.22]);
      P.b(In, 0, 0.97, -0.12, w - 0.2, 0.1, 0.06, 'chrome', 0xe0e4ea, [0.3, 0.1, 0.06]);   // 押す板
      const G = K.body('bw_medalglass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, 0, 0.85, 0.439, w - 0.02, 0.75, 0.022, 'glass', 0xe8f4fa, [0.12, 0.12, 0.022]);
      for (const sx of [-1, 1]) P.b(G, sx * (w / 2 - 0.011), 0.85, -0.03, 0.022, 0.75, 0.92, 'glass', 0xe8f4fa, [0.022, 0.12, 0.12]);
      P.b(C, 0, 0.85, -0.47, w, 0.75, 0.06, 'paint', 0x2a1030, [0.35, 0.25, 0.06]);
      const T = K.body('bw_medaltop', { snd: 'metal', landSnd: 'heavy_land' });
      P.b(T, 0, 1.6, 0, w, 0.22, 1.0, 'paint', 0x8a1c4a, [0.35, 0.22, 0.33]);
      P.b(T, 0, 1.64, 0.5075, w - 0.1, 0.14, 0.015, 'lamp', 0xffd040, [0.35, 0.14, 0.015]);
      const L = K.body('bw_beacon', { snd: 'glass_small' });
      for (const [x, col] of [[-0.45, 0xff3a3a], [0, 0x3fb8ff], [0.45, 0x40ff80]]) { P.b(L, x, 1.82, 0.1, 0.06, 0.08, 0.06, 'metal', 0x2a2a30, 1); P.b(L, x, 1.9, 0.1, 0.18, 0.16, 0.18, 'lamp', col, 1); }
    },
    // カプセルのおもちゃの機械(2台を 2段)。正面が +z
    bw_gacha(K, P, o) {
      const cols = [0xff5a3a, 0x3fb8ff, 0xffd040, 0x40ffb0, 0xff3fa0, 0x8a5cff, 0xf0ece2];
      const S = K.body('bw_gachastand', { snd: 'metal' });
      P.b(S, 0, 0, 0, 0.9, 0.3, 0.5, 'metal', 0x2a2a30, [0.3, 0.3, 0.25]);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
        const x = -0.22 + c * 0.44, y = 0.3 + r * 0.82, col = r ? 0x2a5ab0 : 0xd8202a;
        const B = K.body('bw_gachabody', { snd: 'plastic' });
        P.b(B, x, y, 0, 0.42, 0.36, 0.44, 'plastic', col, [0.21, 0.18, 0.22]);
        P.b(B, x, y + 0.12, 0.2275, 0.14, 0.14, 0.015, 'chrome', 0xd0d4da, 1);
        P.b(B, x + 0.11, y + 0.04, 0.2275, 0.1, 0.08, 0.015, 'plastic', 0x111114, 1);
        const C = K.body('bw_capsules', { snd: 'plastic' });
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) P.b(C, x - 0.11 + i * 0.11, y + 0.36, -0.06 + j * 0.12, 0.09, 0.09, 0.09, 'plastic', cols[(i + j * 3 + r * 2 + c) % cols.length], 1);
        P.b(C, x, y + 0.45, 0, 0.18, 0.09, 0.18, 'plastic', cols[(r + c + 3) % cols.length], 1);
        const G = K.body('bw_gachaglobe', { shatter: true, stick: true, snd: 'glass_small' });
        P.b(G, x, y + 0.36, 0.17, 0.38, 0.36, 0.022, 'glass', 0xe8f4fa, [0.095, 0.09, 0.022]);
        P.b(G, x, y + 0.36, -0.17, 0.38, 0.36, 0.022, 'glass', 0xe8f4fa, [0.095, 0.09, 0.022]);
        for (const sx of [-1, 1]) P.b(G, x + sx * 0.179, y + 0.36, 0, 0.022, 0.36, 0.318, 'glass', 0xe8f4fa, [0.022, 0.09, 0.08]);
        P.b(G, x, y + 0.72, 0, 0.42, 0.1, 0.42, 'plastic', col, [0.21, 0.1, 0.21]);
      }
    },
    // ゲームの箱(画面に 色の もよう・ボタン・上の 光る看板)。正面が +z
    bw_arcade(K, P, o) {
      const c = o.c || 0x2a2a6a, B = K.body('bw_arcade', { snd: 'tv_break' });
      P.b(B, 0, 0, 0, 0.7, 0.85, 0.75, 'paint', c, [0.35, 0.28, 0.25]);
      P.b(B, 0, 0.85, 0.08, 0.7, 0.08, 0.6, 'paint', 0x1a1a1e, [0.35, 0.08, 0.3]);
      P.b(B, 0, 0.93, -0.12, 0.7, 0.95, 0.5, 'paint', c, [0.35, 0.32, 0.25]);
      P.b(B, 0, 1.88, -0.05, 0.7, 0.3, 0.64, 'paint', c, [0.35, 0.3, 0.32]);
      P.b(B, 0, 1.92, 0.2775, 0.62, 0.22, 0.015, 'lamp', o.lc || 0xff3fa0, [0.31, 0.22, 0.015]);
      const S = K.body('bw_screen', { stick: true, snd: 'tv_break' });
      P.b(S, 0, 1.0, 0.14, 0.6, 0.76, 0.02, 'screen', 0x101830, [0.3, 0.38, 0.02]);
      const pal = [0xffd040, 0x3fe0ff, 0xff3fa0, 0x40ff80];
      for (let i = 0; i < 5; i++) P.b(S, -0.22 + (i % 3) * 0.2, 1.1 + ((i * 7) % 5) * 0.12, 0.1575, 0.1, 0.08, 0.015, 'screen', pal[(i + (o.k || 0)) % 4], 1);
      for (const [x, col] of [[-0.2, 0xe82a3a], [0.05, 0x3fb8ff], [0.17, 0xffd040]]) P.b(B, x, 0.93, 0.25, 0.07, 0.03, 0.07, 'plastic', col, 1);
    },
    // エアホッケーの台(白い面・まん中の線・円盤とマレット)
    bw_hockey(K, P, o) {
      const T = K.body('bw_hockey', { snd: 'plastic' }), w = 1.1, d = 1.9;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(T, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.1), 0.1, 0.62, 0.1, 'metal', 0x2a2a30, [0.1, 0.31, 0.1]);
      P.b(T, 0, 0.62, 0, w, 0.16, d, 'paint', 0x2a5ab0, [0.37, 0.16, 0.38]);
      P.b(T, 0, 0.78, 0, w - 0.1, 0.02, d - 0.1, 'plastic', 0xf0f2f6, [0.33, 0.02, 0.36]);
      P.b(T, 0, 0.8, 0, w - 0.1, 0.006, 0.03, 'plastic', 0xe82a3a, [0.33, 0.006, 0.03]);
      for (const sx of [-1, 1]) P.b(T, sx * (w / 2 - 0.025), 0.78, 0, 0.05, 0.06, d, 'plastic', 0x1a1a1e, [0.05, 0.06, 0.38]);
      for (const sz of [-1, 1]) P.b(T, 0, 0.78, sz * (d / 2 - 0.025), w, 0.06, 0.05, 'plastic', 0x1a1a1e, [0.37, 0.06, 0.05]);
      const K2 = K.body('bw_puck', { snd: 'plastic' }); P.b(K2, 0.1, 0.8, 0.3, 0.1, 0.02, 0.1, 'plastic', 0xe82a3a, 1);
      for (const [x, z, col] of [[-0.15, 0.7, 0xffd040], [0.2, -0.65, 0x40ff80]]) { const M = K.body('bw_mallet', { snd: 'plastic' }); P.b(M, x, 0.8, z, 0.14, 0.04, 0.14, 'plastic', col, 1); P.b(M, x, 0.84, z, 0.06, 0.08, 0.06, 'plastic', col, 1); }
    },
    // 景品の棚(壁につく。ぬいぐるみ玉と 箱)
    bw_prizes(K, P, o) {
      const S = K.body('bw_prizeshelf', { stick: true, snd: 'wood' }), w = o.w || 2.4;
      P.b(S, 0, 0, 0.02, w, 1.9, 0.04, 'wood', 0xf0ece2, [0.4, 0.38, 0.04]);
      const cols = [0xffd040, 0x3fb8ff, 0xff3fa0, 0x8a5cff, 0x40ffb0, 0xff7a3a];
      [0.3, 0.95, 1.6].forEach((y, r) => {
        const B = K.body('bw_prizeboard', { stick: true, snd: 'wood' });
        P.b(B, 0, y, 0.2, w, 0.04, 0.32, 'wood', 0xd8c8a8, [w / 4, 0.04, 0.32]);
        const n = Math.floor(w / 0.34);
        for (let i = 0; i < n; i++) {
          const X = K.body('bw_prize', { snd: 'soft', landSnd: 'soft' }), x = -w / 2 + (i + 0.5) * w / n, col = cols[(i + r * 2) % cols.length];
          if ((i + r) % 3 === 2) P.b(X, x, y + 0.04, 0.2, 0.24, 0.3, 0.2, 'paper', col, [0.24, 0.3, 0.2]);
          else { P.b(X, x, y + 0.04, 0.2, 0.24, 0.24, 0.22, 'fabric', col, [0.24, 0.24, 0.22]); P.b(X, x, y + 0.28, 0.2, 0.16, 0.08, 0.16, 'fabric', col, 1); }
        }
      });
    },
    // ネオンの星(壁につく)
    bw_neonStar(K, P, o) {
      const pt = ['....#....', '...###...', '#########', '.#######.', '..#####..', '.###.###.', '##.....##'], px = o.px || 0.11, rows = pt.length, cols = pt[0].length;
      const B = K.body('bw_neonboard', { stick: true, snd: 'plastic' });
      P.b(B, 0, 0, 0.01, cols * px + 0.12, rows * px + 0.12, 0.02, 'plastic', 0x101014, [0.3, 0.3, 0.02]);
      const N = K.body('bw_neonstar', { stick: true, lamp: true, snd: 'neon' });
      pt.forEach((r, j) => { for (let i = 0; i < cols; i++) if (r[i] === '#') P.b(N, -cols * px / 2 + (i + 0.5) * px, 0.06 + (rows - 1 - j) * px, 0.035, px, px, 0.03, 'neon', o.col || 0xffd040, 1); });
    },
  },
  areas: [
    // ---- エリア1: レーン ----
    { time: 28,
      goal: { text: 'レーンを こわせ', target: '点数の板' },
      room: { x0: -2.95, x1: 2.95, zf: -2.9, zb: -12.8, h: 3.6, wall: 0x2c2650, baseColor: 0x0c0a18, skip: ['B'],
        floor: { mat: 'carpet', colors: [0x2a2d62, 0x34245e], tile: 0.8 },
        pillarX: [-2.83, 2.83], pillarZ: [-3.4, -8.0, -12.4], pillarMat: 'metal', pillarColor: 0x3a3660, pillarSize: 0.24,
        beamColor: 0x1e1c38, ceilColor: 0x1a1934, lampX: [-1.6, 1.6], lampZ: [-6.2], lampColor: 0xeef2ff },
      items: [
        // レーン3本と ふち
        ['bw_lane', LANES[0], 0, 0], ['bw_lane', LANES[1], 0, 0], ['bw_lane', LANES[2], 0, 0],
        ['bw_cap', -0.9, 0, 0, { color: NEON[0] }], ['bw_cap', 0.9, 0, 0, { color: NEON[3] }],
        ['bw_cap', -2.635, 0, 0, { w: 0.13, color: NEON[2] }], ['bw_cap', 2.635, 0, 0, { w: 0.13, color: NEON[2] }],
        // ピンの台の横の 鉄の板・機械・飾りの壁
        //   鉄の板は レーンごとに 左右1枚ずつ(となりの レーンの板と 背中あわせ)。1つの箱は 自分の2枚にだけ 乗る
        ...LANES.flatMap((lx, n) => [-1, 1].map((sd) => ['bw_kick', lx + sd * 0.855, 0, 0, { w: 0.09, color: NEON[(n * 2 + (sd > 0 ? 1 : 0)) % 4] }])),
        ['bw_machine', LANES[0], 0, 0, { k: 0 }], ['bw_machine', LANES[1], 0, 0, { k: 1 }], ['bw_machine', LANES[2], 0, 0, { k: 2 }],
        ['bw_fascia', LANES[0], 0, 0, { n: 0 }], ['bw_fascia', LANES[1], 0, 0, { n: 1, target: 0.25 }], ['bw_fascia', LANES[2], 0, 0, { n: 2 }],   // ▼は まん中の レーンだけ(左右は 縦長の画面で はみ出すため)
        ['bw_fasciaEnd', -2.82, 0, 0, { w: 0.26 }], ['bw_fasciaEnd', 2.82, 0, 0, { w: 0.26 }],
        ['bw_pit', 0, -12.6, 0],
        ['bw_ball', -0.24, -7.9, 0, { r: 0.11, c: 0x24307a, c2: 0x5a3ab0, free: true }], ['bw_ball', 1.62, -8.6, 0, { r: 0.11, c: 0xb0203e, c2: 0xe06a3a, free: true }],
        // 横の壁の ネオン
        ['bw_wallNeon', -2.95, -6.4, 1, { c: [NEON[0], NEON[3]] }], ['bw_wallNeon', 2.95, -6.4, 3, { c: [NEON[1], NEON[2]] }],
      ] },
    // ---- エリア2: ピンを並べる機械の裏(奥の壁が はじける) ----
    { time: 18, camera: { pos: [0, 2.3, -11.3], look: [0, 1.15, -19.5] }, moveTime: 2.0,
      spot: { pos: [0, 3.2, -13.4], target: [0, 0.6, -17.5], power: 70, angle: 0.95 },
      hint: '機械の裏だ! ピンの機械と 棚を こわせ',
      goal: { text: '機械の部屋を こわせ', target: 'ピンの機械と ピンの棚' },
      wall: { x: 0, z: -12.95, w: 5.9, h: 3.85, color: 0x2c2650 },
      room: { x0: -2.95, x1: 2.95, zf: -12.8, zb: -19.5, h: 3.4, wall: 0x5a5a62, wallMat: 'concrete', baseColor: 0x1a1a1c, skip: ['R'],
        floor: { mat: 'concrete', colors: [0x5a5a60, 0x54545a], tile: 1.0 },
        pillarX: [-2.5, 2.5], pillarZ: [-13.3, -19.0], pillarColor: 0x5a5a62, pillarSize: 0.4,
        beamColor: 0x3a3a40, ceilColor: 0x46464c, lamps: 'none' },
      items: [
        ['bw_setterBack', -0.85, -18.75, 0, { target: 0.3 }], ['bw_setterBack', 0.85, -18.75, 0],
        ['bw_pinrack', 0.95, -15.7, 0, { target: 0.3 }],
        ['bw_toolcart', -1.0, -15.4, 0],
        ['bw_drum', -1.85, -16.7, 0, { free: true }], ['bw_drum', 2.4, -17.0, 0, { c: 0xc0282a, free: true }],
        ['bw_bench', -2.55, -14.6, 1, { w: 1.4, free: true }],
        ['bw_tube', 0, -16.1, 0, { top: 3.3, free: true }], ['bw_tube', 0, -14.6, 0, { top: 3.3, free: true }],
      ] },
    // ---- エリア3: 横の ゲームコーナー(右の壁が はじける) ----
    { time: 11, camera: { pos: [0.6, 1.65, -16.15], look: [11.5, 1.3, -16.15] }, moveTime: 2.2,
      spot: { pos: [3.6, 3.2, -16.15], target: [8.0, 0.8, -16.15], power: 80, angle: 1.0 },
      hint: 'ゲームコーナーだ! クレーンゲームと メダルの機械を こわせ',
      goal: { text: 'ゲームコーナーを こわせ', target: 'クレーンゲームと メダルの機械' },
      wall: { x: 3.1, z: -16.15, rot: 1, w: 6.7, h: 3.65, color: 0x5a5a62, mat: 'concrete' },
      room: { x0: 2.95, x1: 11.5, zf: -12.8, zb: -19.5, h: 3.4, wall: 0x2a1a3a, baseColor: 0x0c0810, skip: ['L'], front: true,
        floor: { mat: 'carpet', colors: [0x3a1a4a, 0x2a1a5a], tile: 0.6 },
        pillarX: [3.5, 11.0], pillarZ: [-13.3, -19.0], pillarColor: 0x2a1a3a, pillarSize: 0.4,
        beamColor: 0x1a1024, ceilColor: 0x1a1220, lamps: 'panel', lampX: [6.0, 9.5], lampZ: [-16.3], lampColor: 0xffe8f8 },
      items: [
        ['bw_crane', 7.6, -16.9, 3, { target: 0.3 }],
        ['bw_medal', 7.8, -15.05, 3, { target: 0.3 }],
        ['bw_gacha', 7.5, -18.35, 3],
        ['bw_arcade', 7.4, -13.7, 3, { c: 0x2a2a6a, lc: 0x3fe0ff, free: true }],
        ['bw_hockey', 5.2, -16.3, 1],
        ['bw_prizes', 11.5, -16.2, 3, { w: 2.6, free: true }],   // 奥の景品だなは 機械の かげで 弾が とどきにくいので 数えない
        ['bw_neonStar', 11.5, -16.2, 3, { y: 2.1, col: 0xffd040 }],
      ] },
  ],
};
