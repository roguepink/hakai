// 8面「ボウリング場」(v2)。夜の光るボウリング(レーンのふちが光る)。
//   エリア制(5つ): レーン → 奥の ピンを並べる機械の裏 → 横の ゲームコーナー(クレーンゲーム・メダル)
//   → 機械の裏の 左の壁の向こうの 貸しぐつと ボールの売り場 → ふり返って 受付のロビー(大きなピンの像・さいご)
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
// 台の上に のせる ボール(bw_ball と同じ形・y0 = 下の高さ)
function rball(K, P, cx, y0, cz, r, c, c2) {
  const B = K.body('bw_rball', { snd: 'metal' }), n = 9, h = 2 * r / n;
  for (let k = 0; k < n; k++) {
    const yc = -r + (k + 0.5) * h, w = 2 * Math.sqrt(Math.max(0, r * r - yc * yc)) * 0.98 + 0.02, col = k === n - 2 ? c2 : c;
    P.b(B, cx, y0 + k * h - (k ? 0.012 : 0), cz, w * 0.72, h + (k ? 0.012 : 0), w * 0.72, 'paint', col, 1);
    if (w > r * 0.7) { P.b(B, cx, y0 + k * h - (k ? 0.012 : 0), cz, w, h + (k ? 0.012 : 0), w * 0.42, 'paint', col, 1); P.b(B, cx, y0 + k * h - (k ? 0.012 : 0), cz, w * 0.42, h + (k ? 0.012 : 0), w, 'paint', col, 1); }   // 角を おとして 丸く
  }
  for (const [dx, dy] of [[-0.035, 0.0], [0.035, 0.0], [0, -0.05]]) P.b(B, cx + dx, y0 + r * 1.35 + dy, cz + r * 0.62, 0.028, 0.028, 0.03, 'rubber', 0x0c0c0e, 1);   // 指の 穴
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
  title: 'ボウリング場', sub: 'レーン → 機械の裏 → ゲーム → 貸しぐつ → ロビー',
  color: '#2a3a6a', minLight: 0.45, hp: 1.42, backdrop: 'night',
  starTime: 15,
  camera: { pos: [0, 1.3, -6.0], look: [0, 0.3, -11.5], fov: 66 },   // レーンの上まで 前に出て ピンと 点数の板を 大きく(手前に ころがる ボール)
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

    // ===== 貸しぐつと ボールの売り場(エリア4) =====
    // ボールの台(2段の だんだん・色とりどりの ボール 9こずつ)
    bw_ballrack(K, P, o) {
      const w = o.w || 2.6, F = K.body('bw_ballrack', { snd: 'metal' });
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.03), 0, -0.05, 0.06, 0.62, 0.62, 'metal', 0x2a2b40, [0.06, 0.31, 0.31]);
      const cols = [[0x2a3a9a, 0x4a5ac0], [0xb0203e, 0xe06a3a], [0x1a8a5a, 0x5ad08a], [0xe0a020, 0xf0d060], [0x6a2aa0, 0xb06ae0], [0x111114, 0x3a3a44], [0xe04a9a, 0xf0a0c8]];
      [[0.0, 0.16], [0.36, -0.14]].forEach(([y, z], k) => {
        P.b(F, 0, y, z, w - 0.12 + 0.024, 0.2 + (k ? 0.06 : 0), 0.32, 'plastic', k ? 0x3a2a6a : 0x2a2a5a, [w / 6, 0.2, 0.32]);
        const top = y + 0.2 + (k ? 0.06 : 0);
        P.b(F, 0, top, z + 0.15, w - 0.12, 0.04, 0.03, 'chrome', 0xc0c3c8, [w / 6, 0.04, 0.03]);   // 手前の ふち
        const n = Math.floor((w - 0.16) / 0.27);
        for (let i = 0; i < n; i++) { const c = cols[(i * 3 + k * 2) % cols.length]; rball(K, P, -((n - 1) / 2) * 0.27 + i * 0.27, top, z, 0.12, c[0], c[1]); }
      });
      const L = K.body('bw_racknum', { stick: true, lamp: true }); P.b(L, 0, 0.06, 0.32, w - 0.2, 0.04, 0.02, 'led', 0x3fe0ff, [w / 6, 0.04, 0.02]);
    },
    // 貸しぐつの 棚(壁につく・木の 升目 7×5・中に くつ 1足ずつ)
    bw_shoewall(K, P, o) {
      const w = o.w || 3.2, cols = 7, rows = 5, cw = w / cols, ch = 0.4, d = 0.4, F = K.body('bw_shoewall', { stick: true, snd: 'wood' });
      P.b(F, 0, 0, 0.02, w, rows * ch + 0.5, 0.04, 'wood', 0x6a4a30, [w / 4, 0.5, 0.04]);
      P.b(F, 0, 0, d / 2, w, 0.5, d, 'wood', 0x5a3e28, [w / 4, 0.25, d / 2]);
      for (let j = 0; j <= rows; j++) P.b(F, 0, 0.5 + j * ch, d / 2, w, 0.03, d, 'wood', 0xb08a5a, [w / 4, 0.03, d / 2]);
      for (let i = 0; i <= cols; i++) P.b(F, -w / 2 + i * cw, 0.53, d / 2, 0.03, rows * ch - 0.03, d, 'wood', 0xb08a5a, [0.03, ch, d / 2]);
      const sc = [[0xc8202a, 0xf0ece2], [0x2a4ab0, 0xf0ece2], [0x1a1a1c, 0xd8d8d8], [0x3a8a4a, 0xf0ece2], [0xe0a020, 0x1a1a1c]];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        if ((i * 3 + j * 5) % 11 === 4) continue;   // ところどころ 空き
        const S = K.body('bw_shoes', { snd: 'soft' }), x = -w / 2 + (i + 0.5) * cw, y = 0.53 + j * ch, [c1, c2] = sc[(i + j * 2) % sc.length];
        for (const sx of [-0.055, 0.055]) { P.b(S, x + sx, y, d / 2 + 0.03, 0.09, 0.06, 0.26, 'fabric', c1, 1); P.b(S, x + sx, y + 0.06, d / 2 - 0.03, 0.09, 0.07, 0.12, 'fabric', c2, 1); }
      }
      const N = K.body('bw_shoesign', { stick: true, lamp: true, snd: 'neon' });
      for (let k = 0; k < 9; k++) P.b(N, -0.8 + k * 0.2, rows * ch + 0.62, 0.01, 0.16, 0.12, 0.02, 'neon', NEON[k % 4], 1);
    },
    // 貸しぐつの カウンター(上に ガラスの 小さい ケース・レジ・くつの 消毒スプレー)
    bw_counter(K, P, o) {
      const w = o.w || 2.4, C = K.body('bw_counter', { snd: 'wood' });
      P.b(C, 0, 0, 0, w, 1.0, 0.65, 'wood', 0x2a2a5a, [0.4, 0.33, 0.33]);
      for (let i = 0; i < 6; i++) P.b(C, -w / 2 + (i + 0.5) * w / 6, 0.15, 0.33, w / 6 - 0.04, 0.7, 0.02, 'paint', NEON[i % 4], [w / 12, 0.35, 0.02]);
      P.b(C, 0, 1.0, 0, w + 0.06, 0.05, 0.71, 'marble', 0xe8e4dc, [0.4, 0.05, 0.36]);
      const G = K.body('bw_cglass', { shatter: true, stick: true, snd: 'glass_big' }), gx = w / 2 - 0.45, gw = 0.7, gd = 0.5, gh = 0.4;
      P.b(G, gx, 1.05, gd / 2 - 0.01, gw, gh, 0.02, 'glass', 0xe0f0f6, [0.12, 0.12, 0.02]);
      P.b(G, gx, 1.05, -gd / 2 + 0.01, gw, gh, 0.02, 'glass', 0xe0f0f6, [0.12, 0.12, 0.02]);
      for (const s of [-1, 1]) P.b(G, gx + s * (gw / 2 - 0.01), 1.05, 0, 0.02, gh, gd - 0.04, 'glass', 0xe0f0f6, [0.02, 0.12, 0.12]);
      P.b(G, gx, 1.05 + gh, 0, gw, 0.02, gd, 'glass', 0xe0f0f6, [0.12, 0.02, 0.12]);
      for (let k = 0; k < 3; k++) { const T = K.body('bw_mini', { snd: 'gold_clang' }), x = gx - 0.22 + k * 0.22; P.b(T, x, 1.05, 0, 0.1, 0.04, 0.1, 'gold', 0xd4a640, 1); P.b(T, x, 1.09, 0, 0.03, 0.14, 0.03, 'gold', 0xd4a640, 1); P.b(T, x, 1.23, 0, 0.1, 0.08, 0.1, 'gold', 0xe0b850, 1); }
      const R = K.body('bw_register', { snd: 'plastic' });
      P.b(R, -w / 2 + 0.4, 1.05, -0.05, 0.4, 0.14, 0.36, 'plastic', 0x2a2c30, [0.2, 0.14, 0.18]);
      P.b(R, -w / 2 + 0.4, 1.19, -0.15, 0.34, 0.22, 0.04, 'plastic', 0x1a1a1c, [0.17, 0.11, 0.04]);
      P.b(R, -w / 2 + 0.4, 1.23, -0.125, 0.28, 0.14, 0.01, 'screen', 0x40ff7a, 1);
      for (let k = 0; k < 3; k++) { const B = K.body('bottle', { snd: 'bottle_break' }), x = -0.25 + k * 0.14; P.b(B, x, 1.05, 0.1, 0.08, 0.22, 0.08, 'bottle', [0x3fb8ff, 0x40ffb0, 0xff3fa0][k], 1); P.b(B, x, 1.27, 0.1, 0.04, 0.08, 0.04, 'plastic', 0xf0ece2, 1); }
      const S = K.body('bw_shoes', { snd: 'soft' }); for (const sx of [-0.06, 0.06]) { P.b(S, 0.25 + sx, 1.05, -0.1, 0.1, 0.07, 0.28, 'fabric', 0xc8202a, 1); P.b(S, 0.25 + sx, 1.12, -0.16, 0.1, 0.07, 0.13, 'fabric', 0xf0ece2, 1); }
    },
    // ===== 売り場と ロビーの 小物(エリア4・5) =====
    // ボウリングの かばん(2つ玉の 丸い かばん・持ち手)
    bw_bag(K, P, o) {
      const B = K.body('bw_bag', { snd: 'soft' }), c = o.c || 0x2a3a9a;
      P.b(B, 0, 0, 0, 0.5, 0.06, 0.28, 'rubber', 0x1a1a1c, [0.25, 0.06, 0.28]);
      P.b(B, 0, 0.06, 0, 0.5, 0.26, 0.28, 'fabric', c, [0.25, 0.13, 0.28]);
      P.b(B, 0, 0.32, 0, 0.44, 0.04, 0.22, 'fabric', c, [0.22, 0.04, 0.22]);
      P.b(B, 0, 0.19, 0.145, 0.42, 0.04, 0.012, 'chrome', 0xc0c3c8, 1);
      for (const sx of [-1, 1]) P.b(B, sx * 0.09, 0.36, 0, 0.03, 0.12, 0.03, 'fabric', 0x1a1a1c, 1);
      P.b(B, 0, 0.46, 0, 0.21, 0.03, 0.03, 'fabric', 0x1a1a1c, 1);
    },
    // 床に 置いた ボール(1つ)
    bw_floorball(K, P, o) { rball(K, P, 0, 0, 0, 0.12, o.c || 0x6a2aa0, o.c2 || 0xb06ae0); },
    // 床の マット(レーンの 矢印の 模様)
    bw_mat(K, P, o) {
      const w = o.w || 1.6, d = o.d || 2.4, M = K.body('bw_mat', { snd: 'soft' });
      P.b(M, 0, 0, 0, w, 0.02, d, 'carpet', 0x14142a, [w / 2, 0.02, d / 3]);
      for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.2 + i * (w - 0.4) / 4, zz = (Math.abs(i - 2)) * 0.18; P.b(M, x, 0.02, zz, 0.1, 0.008, 0.3, 'carpet', NEON[i % 4], 1); P.b(M, x, 0.02, zz - 0.2, 0.18, 0.008, 0.1, 'carpet', NEON[i % 4], 1); }
      for (const sx of [-1, 1]) P.b(M, sx * (w / 2 - 0.06), 0.02, 0, 0.05, 0.008, d - 0.1, 'carpet', 0x3fe0ff, [0.05, 0.008, d / 3]);
    },
    // 天井から さげた 三角の 旗の つな(左右の 壁から 壁へ)
    bw_flags(K, P, o) {
      const w = o.w || 6.0, top = o.top || 3.4, y = top - 0.45, F = K.body('bw_flags', { stick: true, snd: 'soft' });
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.02), y - 0.03, 0, 0.03, top - y + 0.03, 0.03, 'metal', 0x8a8c90, 1);
      P.b(F, 0, y - 0.015, 0, w, 0.02, 0.02, 'fabric', 0xe8e4da, [w / 6, 0.02, 0.02]);
      const n = Math.round(w / 0.4);
      for (let i = 0; i < n; i++) { const x = -w / 2 + 0.2 + i * (w - 0.4) / (n - 1), c = NEON[i % 4]; P.b(F, x, y - 0.13, 0, 0.22, 0.13, 0.02, 'fabric', c, 1); P.b(F, x, y - 0.24, 0, 0.1, 0.125, 0.02, 'fabric', c, 1); }
    },
    // 壁の ポスター(ピンと ボールの 絵・字なし)
    bw_poster(K, P, o) {
      const S = K.body('bw_poster', { stick: true, snd: 'paper' }), k = o.k || 0, bg = [0x1a2a6a, 0x6a1a3a, 0x1a4a3a][k % 3];
      P.b(S, 0, 0, 0.015, 0.62, 0.86, 0.03, 'paper', 0xe8e4da, [0.31, 0.43, 0.03]);
      P.b(S, 0, 0.04, 0.03, 0.54, 0.78, 0.03, 'paper', bg, [0.27, 0.39, 0.03]);
      for (const [x, h] of [[-0.12, 0.34], [0, 0.42], [0.12, 0.34]]) { P.b(S, x, 0.3, 0.048, 0.07, h, 0.03, 'paper', 0xf6f4f0, 1); P.b(S, x, 0.3 + h * 0.62, 0.058, 0.08, 0.03, 0.02, 'paper', 0xc8202a, 1); }
      P.b(S, 0.14, 0.12, 0.048, 0.14, 0.14, 0.03, 'paper', NEON[k % 4], 1);
    },
    // 天井から さげた 点数の 画面(2面・黒い わく)
    bw_monitor(K, P, o) {
      const top = o.top || 3.6, M = K.body('bw_monitor', { stick: true, snd: 'tv_break', landSnd: 'heavy_land' });
      P.b(M, 0, top - 0.6, 0, 0.06, 0.6, 0.06, 'metal', 0x1a1a1e, [0.06, 0.3, 0.06]);
      P.b(M, 0, top - 1.18, 0, 1.0, 0.6, 0.08, 'plastic', 0x111114, [0.25, 0.3, 0.08]);
      P.b(M, 0, top - 1.13, 0.045, 0.9, 0.5, 0.01, 'screen', 0x1a2a6a, [0.3, 0.25, 0.01]);
      for (let r = 0; r < 4; r++) { P.b(M, -0.2, top - 0.75 - r * 0.11, 0.052, 0.42, 0.06, 0.006, 'screen', r === 0 ? 0xffd040 : 0x8ac8ff, 1); P.b(M, 0.3, top - 0.75 - r * 0.11, 0.052, 0.16, 0.06, 0.006, 'screen', 0xff6a3a, 1); }
    },
    // 列に ならぶ ための 柵(銀の 柱+青い 帯)
    bw_rope(K, P, o) {
      const n = o.n || 3, sp = o.sp || 1.0, x0 = -(n - 1) * sp / 2;
      for (let i = 0; i < n; i++) {
        const S = K.body('bw_post', { snd: 'metal' }), x = x0 + i * sp;
        P.b(S, x, 0, 0, 0.3, 0.03, 0.3, 'chrome', 0xc9cbce, [0.15, 0.03, 0.15]);
        P.b(S, x, 0.03, 0, 0.06, 0.9, 0.06, 'chrome', 0xc9cbce, [0.06, 0.3, 0.06]);
        if (i < n - 1) { const R = K.body('bw_belt', { stick: true, snd: 'soft' }); P.b(R, x + sp / 2, 0.8, 0, sp - 0.04, 0.07, 0.02, 'fabric', 0x2a4ab0, [sp / 3, 0.07, 0.02]); }
      }
    },
    // 受付の 機械(白い 台・画面・カードの 口)
    bw_kiosk(K, P, o) {
      const B = K.body('bw_kiosk', { snd: 'plastic' });
      P.b(B, 0, 0, 0, 0.5, 1.1, 0.42, 'plastic', 0xe8e6e0, [0.25, 0.37, 0.21]);
      P.b(B, 0, 1.1, -0.02, 0.5, 0.42, 0.18, 'plastic', 0xe8e6e0, [0.25, 0.21, 0.18]);
      P.b(B, 0, 1.15, 0.075, 0.4, 0.32, 0.01, 'screen', 0x3fb8ff, [0.2, 0.16, 0.01]);
      P.b(B, 0.12, 0.85, 0.215, 0.14, 0.03, 0.01, 'plastic', 0x1a1a1c, 1);
      P.b(B, 0, 0.3, 0.215, 0.4, 0.05, 0.01, 'led', NEON[1], [0.2, 0.05, 0.01]);
    },
    // ごみ箱(2つ口の 銀の箱)
    bw_bin(K, P, o) {
      const B = K.body('bw_bin', { snd: 'metal' });
      P.b(B, 0, 0, 0, 0.7, 0.8, 0.4, 'chrome', 0xa8acb2, [0.35, 0.4, 0.4]);
      P.b(B, 0, 0.8, 0, 0.74, 0.04, 0.44, 'metal', 0x2a2b30, [0.37, 0.04, 0.44]);
      for (const [x, c] of [[-0.17, 0x2a6ab0], [0.17, 0xe0a020]]) P.b(B, x, 0.6, 0.205, 0.24, 0.1, 0.01, 'plastic', c, 1);
    },
    // ===== 受付のロビー(エリア5) =====
    // 大きなピンの像(黒い台の上・高さ 2.4m・首に 赤い帯 2本)。首を けずると 上が 落ちる
    bw_bigpin(K, P, o) {
      const S = K.body('bw_pinbase');
      P.b(S, 0, 0, 0, 1.4, 0.4, 1.4, 'marble', 0x1a1a22, [0.35, 0.2, 0.35]);
      P.b(S, 0, 0.4, 0, 1.46, 0.05, 1.46, 'marble', 0x2a2a34, [0.365, 0.05, 0.365]);
      const L = K.body('bw_pinbase-led', { stick: true, lamp: true }); for (const s of [-1, 1]) { P.b(L, 0, 0.18, s * 0.71, 1.4, 0.05, 0.02, 'led', NEON[1], [0.35, 0.05, 0.02]); P.b(L, s * 0.71, 0.18, 0, 0.02, 0.05, 1.4, 'led', NEON[0], [0.02, 0.05, 0.35]); }
      const B = K.body('bw_bigpin', { snd: 'pins', landSnd: 'heavy_land' });
      let y = 0.45;
      [[0.28, 0.15], [0.4, 0.25], [0.46, 0.3], [0.44, 0.25], [0.36, 0.2], [0.26, 0.18], [0.2, 0.15, 1], [0.19, 0.1], [0.2, 0.1, 1], [0.24, 0.15], [0.28, 0.2], [0.28, 0.2], [0.23, 0.14], [0.14, 0.08]].forEach(([r, h, red]) => {
        const c = red ? 0xc8202a : 0xf6f4f0;
        for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) { const ww = 2 * r * hw; P.b(B, 0, y, zc * r, ww, h, bw * r + 0.002, 'ceramic', c, [0.23, 0.15, 0.23]); }
        y += h;
      });
    },
    // トロフィーの ガラスケース(3段・金と銀の トロフィー)
    bw_trophy(K, P, o) {
      const w = o.w || 1.1, d = 0.5, H = 1.9, F = K.body('bw_tcase');
      P.b(F, 0, 0, 0, w, 0.3, d, 'wood', 0x2a1e16, [w / 3, 0.3, d / 2]);
      P.b(F, 0, 0.3, -d / 2 + 0.02, w, H - 0.3, 0.04, 'wood', 0x3a2a1e, [w / 3, 0.4, 0.04]);
      P.b(F, 0, H, 0, w, 0.08, d, 'wood', 0x2a1e16, [w / 3, 0.08, d / 2]);
      const G = K.body('bw_tglass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, 0, 0.3, d / 2 - 0.01, w, H - 0.3, 0.02, 'glass', 0xe0f0f6, [0.15, 0.15, 0.02]);
      for (const s of [-1, 1]) P.b(G, s * (w / 2 - 0.01), 0.3, 0.01, 0.02, H - 0.3, d - 0.06, 'glass', 0xe0f0f6, [0.02, 0.15, 0.15]);
      [0.3, 0.82, 1.34].forEach((y, k) => {
        const Sh = K.body('bw_tshelf', { shatter: true, stick: true, snd: 'glass_big' }); P.b(Sh, 0, y, 0.01, w - 0.04, 0.02, d - 0.06, 'glass', 0xe0f0f6, [0.2, 0.02, 0.2]);
        for (let i = 0; i < 3; i++) {
          const T = K.body('bw_trophy', { snd: 'gold_clang' }), x = -w / 3 + i * w / 3, gold = (i + k) % 3 !== 1, c = gold ? 0xd4a640 : 0xc8ccd4, m = gold ? 'gold' : 'chrome', s = 1 - k * 0.12, yy = y + 0.02;
          P.b(T, x, yy, 0.02, 0.16 * s, 0.06, 0.12, 'marble', 0x1a1a1c, 1);
          P.b(T, x, yy + 0.06, 0.02, 0.04, 0.16 * s, 0.04, m, c, 1);
          P.b(T, x, yy + 0.06 + 0.16 * s, 0.02, 0.18 * s, 0.14 * s, 0.14 * s, m, c, 1);
          for (const sx of [-1, 1]) P.b(T, x + sx * 0.11 * s, yy + 0.1 + 0.16 * s, 0.02, 0.04, 0.08, 0.03, m, c, 1);
        }
      });
    },
    // 売店の カウンター(ジュースの機械・紙コップの 山・びん)
    bw_snack(K, P, o) {
      const w = o.w || 1.6, C = K.body('bw_snack', { snd: 'wood' });
      P.b(C, 0, 0, 0, w, 1.0, 0.6, 'wood', 0x5a1e2a, [0.4, 0.33, 0.3]);
      P.b(C, 0, 0.3, 0.305, w - 0.1, 0.06, 0.02, 'led', NEON[2], [0.4, 0.06, 0.02]);
      P.b(C, 0, 1.0, 0, w + 0.06, 0.05, 0.66, 'marble', 0xe8e4dc, [0.4, 0.05, 0.33]);
      const M = K.body('bw_soda', { snd: 'metal' }), mx = -w / 2 + 0.4;
      P.b(M, mx, 1.05, -0.1, 0.6, 0.6, 0.42, 'chrome', 0xc0c3c8, [0.3, 0.3, 0.21]);
      P.b(M, mx, 1.4, 0.115, 0.5, 0.2, 0.02, 'screen', 0xff6a3a, [0.25, 0.2, 0.02]);
      for (let i = 0; i < 4; i++) P.b(M, mx - 0.18 + i * 0.12, 1.22, 0.13, 0.05, 0.08, 0.05, 'plastic', 0x1a1a1c, 1);
      for (let k = 0; k < 3; k++) { const Cp = K.body('bw_cups', { snd: 'plastic' }), x = 0.05 + k * 0.16; for (let j = 0; j < 4 + k; j++) P.b(Cp, x, 1.05 + j * 0.06, 0.12, 0.1, 0.06, 0.1, 'plastic', j % 2 ? 0xf0ece2 : 0xc8202a, 1); }
      for (let k = 0; k < 3; k++) { const B = K.body('bottle', { snd: 'bottle_break' }), x = w / 2 - 0.12 - k * 0.12; P.b(B, x, 1.05, -0.12, 0.08, 0.26, 0.08, 'bottle', [0x6a3a12, 0x2a5a2a, 0xd8e8f0][k], 1); P.b(B, x, 1.31, -0.12, 0.035, 0.08, 0.035, 'bottle', [0x6a3a12, 0x2a5a2a, 0xd8e8f0][k], 1); }
    },
    // 光る ピンの かんばん(壁につく)
    bw_neonPin(K, P, o) {
      const pt = ['..##..', '.####.', '..##..', '.####.', '######', '######', '.####.'], px = o.px || 0.09, rows = pt.length, cols = pt[0].length;
      const B = K.body('bw_neonboard', { stick: true, snd: 'plastic' });
      P.b(B, 0, 0, 0.01, cols * px + 0.12, rows * px + 0.12, 0.02, 'plastic', 0x101014, [0.3, 0.3, 0.02]);
      const N = K.body('bw_neonpin', { stick: true, lamp: true, snd: 'neon' });
      pt.forEach((r, j) => { for (let i = 0; i < cols; i++) if (r[i] === '#') P.b(N, -cols * px / 2 + (i + 0.5) * px, 0.06 + (rows - 1 - j) * px, 0.035, px, px, 0.03, 'neon', j === 2 ? 0xff3a4a : (o.col || 0xf0f0ff), 1); });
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
    { time: 23, camera: { pos: [0, 2.3, -11.3], look: [0, 1.15, -19.5] }, moveTime: 2.0,
      spot: { pos: [0, 3.2, -13.4], target: [0, 0.6, -17.5], power: 70, angle: 0.95 },
      hint: '機械の裏だ! ピンの機械と 棚を こわせ',
      goal: { text: '機械の部屋を こわせ', target: 'ピンの機械と ピンの棚' },
      wall: { x: 0, z: -12.95, w: 5.9, h: 3.85, color: 0x2c2650 },
      room: { x0: -2.95, x1: 2.95, zf: -12.8, zb: -19.5, h: 3.4, wall: 0x5a5a62, wallMat: 'concrete', baseColor: 0x1a1a1c, skip: ['R', 'L'],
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
    { time: 21, camera: { pos: [0.6, 1.65, -16.15], look: [11.5, 1.3, -16.15] }, moveTime: 2.2,
      spot: { pos: [3.6, 3.2, -16.15], target: [8.0, 0.8, -16.15], power: 80, angle: 1.0 },
      hint: 'ゲームコーナー! クレーンと メダル機と ホッケー台を こわせ',
      goal: { text: 'ゲームコーナーを こわせ', target: 'クレーンと メダル機と ホッケー台' },
      wall: { x: 3.1, z: -16.15, rot: 1, w: 6.7, h: 3.65, color: 0x5a5a62, mat: 'concrete' },
      room: { x0: 2.95, x1: 11.5, zf: -12.8, zb: -19.5, h: 3.4, wall: 0x2a1a3a, baseColor: 0x0c0810, skip: ['L'], front: true,
        floor: { mat: 'carpet', colors: [0x3a1a4a, 0x2a1a5a], tile: 0.6 },
        pillarX: [3.5, 11.0], pillarZ: [-13.3, -19.0], pillarColor: 0x2a1a3a, pillarSize: 0.4,
        beamColor: 0x1a1024, ceilColor: 0x1a1220, lamps: 'panel', lampX: [6.0, 9.5], lampZ: [-16.3], lampColor: 0xffe8f8 },
      items: [
        ['bw_crane', 7.6, -16.9, 3, { target: 0.45 }],
        ['bw_medal', 7.8, -15.05, 3, { target: 0.45 }],
        ['bw_gacha', 7.5, -18.35, 3],
        ['bw_arcade', 7.4, -13.7, 3, { c: 0x2a2a6a, lc: 0x3fe0ff }],   // 採点11回目: 速い人で 4秒台だったので 数える物に もどす(slow は 時間に 余りが ある)
        ['bw_gacha', 9.7, -18.6, 3], ['bw_kiosk', 10.4, -14.2, 3], ['bw_bin', 10.5, -17.6, 3],
        ['bw_kiosk', 5.4, -14.5, 2], ['bw_bin', 5.4, -17.95, 0],
        ['bw_bin', 4.2, -15.0, 3], ['bw_gacha', 4.3, -17.4, 3], ['bw_bin', 6.4, -17.4, 0],   // 採点11回目: 速い人で 4.0秒だったので 手前に 数える物を 3つ
        ['bw_hockey', 5.2, -16.3, 1, { target: 0.45 }],
        ['bw_prizes', 11.5, -16.2, 3, { w: 2.6, free: true }],   // 奥の景品だなは 機械の かげで 弾が とどきにくいので 数えない
        ['bw_neonStar', 11.5, -16.2, 3, { y: 2.1, col: 0xffd040 }],
        ['bw_neonStar', 9.4, -19.5, 0, { y: 2.2, px: 0.08, col: 0x3fe0ff }], ['bw_neonStar', 9.4, -12.8, 2, { y: 2.2, px: 0.08, col: 0xff3fa0 }],
      ] },
    // ---- エリア4: 貸しぐつと ボールの売り場(機械の裏の 左の壁が はじける) ----
    { time: 20, camera: { pos: [-0.6, 1.65, -16.15], look: [-11.5, 1.2, -16.15] }, moveTime: 2.2,
      spot: { pos: [-4.0, 3.2, -16.15], target: [-8.0, 0.6, -16.15], power: 80, angle: 1.0 },
      hint: '貸しぐつの 売り場だ! くつの棚と ボールを こわせ',
      goal: { text: '売り場を こわせ', target: 'くつの棚と ボールの台' },
      wall: { x: -3.1, z: -16.15, rot: 1, w: 6.7, h: 3.65, color: 0x5a5a62, mat: 'concrete' },
      room: { x0: -11.5, x1: -2.95, zf: -12.8, zb: -19.5, h: 3.4, wall: 0x3a3070, baseColor: 0x0c0a18, skip: ['R'],
        floor: { mat: 'carpet', colors: [0x1e3a6a, 0x3a1e5a], tile: 1.0 },
        pillarX: [-11.0], pillarZ: [-13.3, -19.0], pillarColor: 0x3a3070, pillarSize: 0.4,
        beamColor: 0x1e1c38, ceilColor: 0x1a1934, lamps: 'panel', lampX: [-5.6, -9.0], lampZ: [-16.15], lampColor: 0xeef2ff },
      items: [
        ['bw_ballrack', -4.5, -16.15, 1, { w: 2.6, target: 0.2 }],
        ['bw_counter', -7.6, -16.15, 1, { w: 2.4 }],
        ['bw_shoewall', -11.5, -16.15, 1, { w: 3.2, target: 0.2 }],
        ['vending', -10.85, -18.3, 1], ['vending', -10.85, -14.05, 1],
        ['bw_neonStar', -6.0, -19.5, 0, { y: 1.6, col: 0x3fe0ff, px: 0.09, free: true }], ['bw_neonStar', -6.0, -12.8, 2, { y: 1.6, col: 0xff3fa0, px: 0.09, free: true }],
        ['bw_mat', -3.1, -16.15, 1, { w: 1.7, d: 2.2, free: true }],
        ['bw_bag', -3.95, -14.95, 1, { c: 0x2a3a9a, free: true }], ['bw_bag', -3.95, -17.35, 3, { c: 0xb0203e, free: true }],
        ['bw_floorball', -3.75, -16.75, 0, { c: 0xe0a020, c2: 0xf0d060 }], ['bw_floorball', -3.8, -15.6, 0, { c: 0x1a8a5a, c2: 0x5ad08a }],
        ['bw_poster', -8.6, -12.8, 2, { y: 1.0, k: 0 }], ['bw_poster', -8.6, -19.5, 0, { y: 1.0, k: 1 }],
        ['bw_flags', -6.0, -16.15, 1, { w: 6.6, top: 3.4, free: true }],
      ] },
    // ---- エリア5: 受付の ロビー(ふり返ると 手前の壁が はじける・さいご) ----
    { time: 20, camera: { pos: [-7.2, 1.65, -13.3], look: [-7.2, 1.5, -2.9] }, moveTime: 2.2,
      spot: { pos: [-7.2, 3.3, -11.0], target: [-7.2, 0.8, -6.5], power: 90, angle: 1.0 },
      hint: 'ロビーだ! 大きなピンを たおせ',
      goal: { text: 'ロビーを こわせ', target: '大きなピンと トロフィー' },
      wall: { x: -7.2, z: -12.95, w: 8.55, h: 3.65, color: 0x3a3070 },
      room: { x0: -11.5, x1: -2.95, zf: -2.9, zb: -12.8, h: 3.6, wall: 0x2a4a7a, baseColor: 0x0c0a18, skip: ['R', 'B'], front: true,
        windowsF: [[-8.8, -5.6]], winY: [0.9, 2.5], glass: 0x8a9ac8,
        floor: { mat: 'carpet', colors: [0x2a1a5a, 0x1a2a5a, 0x3a1a4a], tile: 1.0 },
        pillarX: [-9.4, -5.0], pillarZ: [-4.2], pillarColor: 0x2a2a5a, pillarSize: 0.4,
        beamColor: 0x1e1c38, ceilColor: 0x1a1934, lamps: 'panel', lampX: [-7.2], lampZ: [-9.5, -5.6], lampColor: 0xfff2e0 },
      items: [
        ['bw_bigpin', -7.2, -6.2, 0, { target: 0.4 }],
        ['bw_trophy', -5.9, -8.4, 2, { w: 1.1, target: 0.3 }],
        ['bw_snack', -8.7, -8.6, 2, { w: 1.6 }],
        ['bw_ballrack', -7.2, -9.9, 2, { w: 1.6 }],
        ['vending', -10.6, -3.45, 2], ['vending', -3.8, -3.45, 2],
        ['bw_neonPin', -7.2, -2.9, 2, { y: 2.55, px: 0.085 }],
        ['sofa', -10.6, -10.4, 1, { color: 0x3a2a6a, free: true }], ['sofa', -3.85, -10.4, 3, { color: 0x6a2a4a, free: true }],
        ['bw_monitor', -9.0, -5.6, 2, { top: 3.6 }], ['bw_monitor', -5.4, -5.6, 2, { top: 3.6 }],
        ['bw_rope', -7.2, -7.75, 0, { n: 3, sp: 0.95 }],
        ['bw_kiosk', -4.15, -7.0, 2], ['bw_bin', -10.75, -7.2, 1],
        ['bw_bin', -8.4, -7.1, 0], ['bw_bin', -6.0, -9.3, 2],   // 採点11回目: 速い人で 4.3秒の ときが あったので 画面の まん中に ごみ箱を 2つ
        ['bw_bag', -9.7, -9.9, 0, { c: 0x6a2aa0 }],
        ['bw_poster', -11.5, -6.0, 1, { y: 1.1, k: 2 }],
        ['bw_flags', -7.2, -8.2, 0, { w: 8.4, top: 3.6, free: true }],
      ] },
  ],
};
