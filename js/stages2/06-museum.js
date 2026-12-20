// 6面「美術館」(v2)。高い天井・白い壁・天窓の明るい展示室。
//   手前から: ガラスのショーケースと大きなつぼ → 赤い大きな輪の彫刻 → ベンチと吊りオブジェ → 大理石の積み木の塔 → 白い仕切り壁の大きな絵 → 奥の高い窓
//   物の名前は mu_ で始める(ほかの面の物と ぶつからないように)
const WHITE = 0xeeebe4, PLINTH = 0xe6e2da;
const pickc = (a, i) => a[((i % a.length) + a.length) % a.length];

// 丸い輪切り 1枚 = 奥行き方向に 3本の帯(まん中が広い)で 八角形に近い円。帯は1つのかたまり(点々に見せない)
function disk(K, P, B, cx, y0, cz, r, h, mat, col) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, [w > 0.8 ? w / 2 : w, h, bw * r + 0.002]);
  }
}
// つぼ・器: 下から [半径, 高さ, 色?] を積む(ろくろで回した形)。y0 = 置く高さ。1つの器は 24かたまり以下(倒れても大くずれにしない)
function vase(K, P, cx, y0, cz, prof, color, band, big) {
  const V = K.body('vase', big ? { snd: 'ceramic_break' } : {});
  let y = y0;
  prof.forEach(([r, h], i) => {
    disk(K, P, V, cx, y, cz, r, h, 'ceramic', band && band.rows.includes(i) ? band.color : color);
    y += h;
  });
  return y;
}
const PROF = {
  jar: [[0.09, 0.03], [0.14, 0.07], [0.165, 0.12], [0.15, 0.06], [0.1, 0.05], [0.065, 0.05], [0.085, 0.02]],
  bottle: [[0.07, 0.03], [0.1, 0.12], [0.085, 0.04], [0.04, 0.1], [0.032, 0.05], [0.048, 0.02]],
  bowl: [[0.06, 0.02], [0.11, 0.03], [0.15, 0.03], [0.17, 0.02]],
  tall: [[0.11, 0.06], [0.18, 0.14], [0.23, 0.22], [0.2, 0.14], [0.13, 0.1], [0.09, 0.12], [0.12, 0.04]],
};

export default {
  id: 'v2-museum', no: 6,
  title: '美術館', sub: 'ガラスの ケースごと',
  color: '#4a4a5a', time: 60, hp: 1.3, backdrop: 'day',
  camera: { pos: [0, 1.6, 0.85], look: [0, 2.45, -8], fov: 80 },
  light: { sky: '#fbfaf6', ground: '#c9b79a', skyPower: 0.95, sunPower: 0.35, sunColor: '#fff6e6', sun: [-0.3, 1, 0.2], bg: '#cfd6de',
    points: [{ pos: [0, 4.4, -3.5], color: '#fffaf0', power: 7, distance: 13 }, { pos: [0, 4.4, -11.0], color: '#f4f7ff', power: 7, distance: 13 }] },
  spot: { pos: [0, 5.0, -2.0], target: [0, 0.5, -5.5], power: 75, angle: 1.0 },
  blast: 0.62,   // 割合が 38〜48% になるように 少し大きめ
  bgm: { tempo: 92, key: 'F', mood: 'elegant' },
  room: { x0: -3.3, x1: 3.3, zf: 1.2, zb: -14.6, h: 5.2, wall: 0xf3f1ec, baseColor: 0xbdb7ac,
    windowsB: [[-3.05, -1.9], [1.9, 3.05]], winY: [0.7, 4.6], glass: 0xe6f2fa,
    floor: { mat: 'wood', colors: [0xc6a47a, 0xb89566], tile: 0.8 },
    pillarX: [-1.95, 1.95], pillarZ: [-2.2, -7.0, -11.8], pillarMat: 'plaster', pillarColor: 0xf1eee8, pillarSize: 0.46,
    beamColor: 0xe4e1da, ceilColor: 0xf2f0ea, lamps: 'none' },
  props: {
    // 天窓: 小梁と小梁の間の、天井の板に貼りついた 光る板(壊すと暗くなる)
    mu_sky(K, P, o) {
      const L = K.body('skylight', { stick: true, lamp: true }), d = o.d, w = o.w || 2.8;
      P.b(L, 0, 5.14, 0, w, 0.06, d, 'lamp', 0xf6fbff, [0.4, 0.06, d / 3]);
      for (const x of [-w / 2 - 0.04, w / 2 + 0.04]) P.b(L, x, 5.1, 0, 0.08, 0.1, d, 'metal', 0xdcdcd8, [0.08, 0.1, d / 3]);
    },
    // ガラスのショーケース(白い台+ガラスの箱+中の器)。o.hg = ガラスの高さ。角に細い金属のふち
    mu_case(K, P, o) {
      const w = o.w || 0.9, d = o.d || 0.6, hb = o.hb || 0.86, hg = o.hg || 0.8;
      const B = K.body('case');
      P.b(B, 0, 0, 0, w - 0.08, 0.08, d - 0.08, 'plastic', 0x2a2a2c, [w / 3, 0.08, d / 2]);
      P.b(B, 0, 0.08, 0, w, hb - 0.1, d, 'plaster', WHITE, [0.24, 0.2, 0.3]);
      P.b(B, 0, hb - 0.02, 0, w + 0.02, 0.02, d + 0.02, 'wood', 0xdedad2, [w / 3, 0.02, d / 2]);
      P.b(B, 0, hb, 0, w - 0.06, 0.03, d - 0.06, 'fabric', o.cloth || 0x2a2f3a, [w / 3, 0.03, d / 2]);   // 中の 紺の布
      const G = K.body('case-glass', { shatter: true, stick: true, snd: 'glass_big' });
      const y = hb;
      P.b(G, 0, y, d / 2 - 0.01, w, hg, 0.02, 'glass', 0xe8f4fa, 9);
      P.b(G, 0, y, -d / 2 + 0.01, w, hg, 0.02, 'glass', 0xe8f4fa, 9);
      P.b(G, -w / 2 + 0.01, y, 0, 0.02, hg, d - 0.04, 'glass', 0xe8f4fa, 9);
      P.b(G, w / 2 - 0.01, y, 0, 0.02, hg, d - 0.04, 'glass', 0xe8f4fa, 9);
      P.b(G, 0, y + hg, 0, w, 0.02, d, 'glass', 0xe8f4fa, 9);
      // ガラスの角の 金属のふち(ガラスが割れると 支えを失って 落ちる)
      const E = K.body('case-edge', { stick: true, snd: 'metal' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(E, sx * (w / 2 - 0.005), y, sz * (d / 2 - 0.005), 0.022, hg + 0.02, 0.022, 'chrome', 0xc9ccd0, [0.022, hg / 2, 0.022]);
      for (const sz of [-1, 1]) P.b(E, 0, y + hg, sz * (d / 2 - 0.005), w, 0.024, 0.022, 'chrome', 0xc9ccd0, [w / 2, 0.024, 0.022]);
      // 小さな名札
      const T = K.body('label'); P.b(T, w * 0.32, y + 0.03, d / 2 - 0.08, 0.12, 0.02, 0.06, 'paper', 0xf6f4ee, 1);
      (o.v || ['jar', 'bowl']).forEach((k, i, a) => {
        const x = a.length === 1 ? 0 : -w / 2 + (i + 0.5) * w / a.length;
        vase(K, P, x, y + 0.03, -0.04, PROF[k], pickc([0x9fc4b0, 0xe9ecef, 0x9a4a30, 0x2d3a5a, 0xd8c8a4], (o.c || 0) + i), { rows: [3], color: pickc([0x2a4a9a, 0x6a3020, 0xc9a24a], (o.c || 0) + i) });
      });
    },
    // 白い台と 大きなつぼ
    mu_ped(K, P, o) {
      const B = K.body('pedestal'), h = o.h || 1.0;
      P.b(B, 0, 0, 0, 0.56, h, 0.56, 'plaster', PLINTH, [0.28, h / 4, 0.28]);
      P.b(B, 0, h, 0, 0.6, 0.04, 0.6, 'wood', WHITE, [0.3, 0.04, 0.3]);
      vase(K, P, 0, h + 0.04, 0, PROF[o.v || 'tall'], o.color || 0x2f5d6a, { rows: [3], color: o.band || 0xd9c27a }, true);
    },
    // 抽象の彫刻: 大きな平らな板の組み合わせ(後ろに 大きな赤い鉄の板・前に 黒い柱で支えた 白い長い板・横に 黒い細長い板)
    //   どれも 大きな1枚の面に見えるように 継ぎ目なく。板は 大きめに切るので 撃つと ごっそり欠け、下を削ると 上が倒れる
    mu_frames(K, P, o) {
      const S = K.body('plinth'); P.b(S, 0, 0, 0, 1.9, 0.45, 1.9, 'marble', 0x34343a, [0.32, 0.225, 0.32]);
      P.b(S, 0, 0.45, 0, 1.96, 0.04, 1.96, 'marble', 0x4a4a50, [0.49, 0.04, 0.49]);
      const y = 0.49;
      const A = K.body('sculpt-red', { snd: 'gold_clang', landSnd: 'heavy_land' });
      P.b(A, -0.2, y, -0.5, 1.5, 2.0, 0.12, 'metal', 0xb8302a, [0.3, 0.33, 0.12]);          // 大きな赤い板
      P.b(A, -0.2, y + 2.0, -0.5, 1.5, 0.05, 0.16, 'metal', 0x8e2420, [0.5, 0.05, 0.16]);  // 上のふち(少し暗い)
      const G = K.body('sculpt-gold', { snd: 'gold_clang', landSnd: 'heavy_land' });
      P.b(G, 0.72, y, -0.2, 0.34, 2.5, 0.1, 'metal', 0x232428, [0.34, 0.42, 0.1]);          // 黒い細長い板
      const C = K.body('sculpt-post', { snd: 'marble_crack' });
      P.b(C, 0.42, y, 0.32, 0.3, 0.9, 0.3, 'marble', 0x1e1e22, [0.3, 0.3, 0.3]);           // 黒い柱
      const W = K.body('sculpt-white', { snd: 'gold_clang', landSnd: 'heavy_land' });
      P.b(W, 0.15, y + 0.9, 0.32, 1.5, 0.1, 0.62, 'metal', 0xeceae4, [0.3, 0.1, 0.62]);   // 白い長い板(柱の上で 左へ のびる)
    },
    // 大理石の積み木の塔(白黒の立方体を ずらして積む)
    mu_tower(K, P, o) {
      const S = K.body('base'); P.b(S, 0, 0, 0, 0.95, 0.16, 0.95, 'marble', 0x2c2c30, [0.32, 0.16, 0.32]);
      let y = 0.16;
      [[0.78, 0.06], [0.66, -0.1], [0.58, 0.12], [0.5, -0.06], [0.44, 0.08], [0.36, -0.04]].forEach(([s, ox], i) => {
        const C = K.body('cube', { snd: 'marble_crack' });
        P.b(C, ox, y, (i % 2 ? 0.05 : -0.05), s, s, s, 'marble', i % 2 ? 0x2b2b2f : 0xf0ece4, [s / 2, s / 2, s / 2]);
        y += s;
      });
    },
    // 吊り下げの抽象オブジェ: 天井から1本の棒 → 横の腕 → 大きな色の板4枚(赤い正方形・黄色の縦長・青の横長・黒の水平の板)
    //   板は 1枚の大きな面。天井の棒を折ると 全部まとめて 落ちる(くずれた!)
    mu_mobile(K, P, o) {
      const M = K.body('mobile', { stick: true, landSnd: 'heavy_land' }), top = 5.1, m = 'metal', mc = 0x26272a;
      P.b(M, 0, 4.55, 0, 0.06, top - 4.55, 0.06, m, mc, [0.06, 0.28, 0.06]);          // 天井からの棒
      P.b(M, 0.1, 4.51, 0, 3.6, 0.04, 0.05, m, mc, [0.3, 0.04, 0.05]);                // 横の腕
      P.b(M, -1.5, 4.03, 0, 0.03, 0.49, 0.03, m, mc, [0.03, 0.25, 0.03]);             // 左の糸
      P.b(M, -1.5, 3.03, 0, 1.0, 1.01, 0.05, 'paint', 0xc0332a, [0.2, 0.2, 0.05]);  // 赤い正方形
      P.b(M, 1.35, 4.11, 0, 0.03, 0.41, 0.03, m, mc, [0.03, 0.2, 0.03]);
      P.b(M, 1.35, 4.07, 0, 1.7, 0.04, 0.05, m, mc, [0.3, 0.04, 0.05]);               // 右の小さい腕
      P.b(M, 0.6, 3.72, 0, 0.03, 0.36, 0.03, m, mc, [0.03, 0.18, 0.03]);
      P.b(M, 0.6, 2.52, 0, 0.5, 1.21, 0.05, 'paint', 0xe2b02a, [0.25, 0.2, 0.05]);    // 黄色の縦長
      P.b(M, 2.1, 3.77, 0, 0.03, 0.31, 0.03, m, mc, [0.03, 0.16, 0.03]);
      P.b(M, 2.1, 3.3, 0, 0.6, 0.48, 0.05, 'paint', 0x24478a, [0.2, 0.24, 0.05]);    // 青の板
      P.b(M, -0.35, 4.25, 0, 0.03, 0.27, 0.03, m, mc, [0.03, 0.14, 0.03]);
      P.b(M, -0.35, 4.2, 0, 1.0, 0.05, 0.7, 'paint', 0x1d1d20, [0.25, 0.05, 0.25]);   // 黒い水平の板(下から 見上げる)
    },
    // 天井から さげた 展覧会の幕(大きな色の面2つ)。上の金属の棒が 天井に つく。下を撃つと ちぎれて落ちる
    mu_banner(K, P, o) {
      const B = K.body('banner', { stick: true, snd: 'soft', landSnd: 'soft' }), w = o.w || 1.1, h = o.h || 2.4, top = 5.2;
      P.b(B, 0, top - 0.07, 0, w + 0.1, 0.07, 0.07, 'metal', 0x2a2b2e, [(w + 0.1) / 2, 0.07, 0.07]);
      const c = o.c || [0xb8302a, 0xf0ece2];
      P.b(B, 0, top - 0.07 - h * 0.62 + 0.012, 0, w, h * 0.62, 0.03, 'fabric', c[0], [w / 4, h * 0.62 / 7, 0.03]);
      P.b(B, 0, top - 0.07 - h + 0.012, 0, w, h * 0.38, 0.03, 'fabric', c[1], [w / 4, h * 0.38 / 4, 0.03]);
      P.b(B, 0, top - 0.07 - h - 0.04 + 0.012, 0, w + 0.06, 0.05, 0.05, 'metal', 0x2a2b2e, [(w + 0.06) / 2, 0.05, 0.05]);
    },
    // 額(色の面の抽象模様)。壁に貼りつく。o.w o.h、o.k で模様をかえる
    mu_frame(K, P, o) {
      const F = K.body('frame', { stick: true }), w = o.w || 1.4, h = o.h || 1.0, f = 0.07, fm = o.gold ? 'gold' : 'wood', fc = o.gold ? 0xc9a24a : 0x2a2622;
      P.b(F, 0, 0, 0, w, f, 0.08, fm, fc, [0.35, f, 0.08]);
      P.b(F, 0, h - f, 0, w, f, 0.08, fm, fc, [0.35, f, 0.08]);
      P.b(F, -w / 2 + f / 2, f, 0, f, h - 2 * f, 0.08, fm, fc, [f, 0.35, 0.08]);
      P.b(F, w / 2 - f / 2, f, 0, f, h - 2 * f, 0.08, fm, fc, [f, 0.35, 0.08]);
      P.b(F, 0, f, -0.02, w - 2 * f, h - 2 * f, 0.04, 'paper', o.bg || 0xf2eee4, [0.3, 0.3, 0.04]);
      const iw = w - 2 * f, ih = h - 2 * f, k = o.k || 0, y0 = f;
      const pal = [[0xc0392b, 0xe0a42a, 0x22406e, 0x111111], [0x2e5e4e, 0xd8c9a0, 0xb4532a, 0x1d2a3a], [0x6a2c5a, 0xe86a3a, 0xf0d28a, 0x2a2a2a], [0x1f4e79, 0x7fb3c8, 0xe3e0d2, 0xc23b22]][k % 4];
      // 横に3つの色の帯(大きさを少しずつ変える)+ 小さな四角と円
      const hs = [[0.08, 0.38], [0.48, 0.2], [0.72, 0.2]];
      hs.forEach(([a, hh], i) => P.b(F, (i - 1) * iw * 0.04, y0 + ih * a, 0.005, iw * (0.82 - i * 0.08), ih * hh, 0.01, 'paper', pal[i], [iw / 4, ih * hh, 0.01]));
      P.b(F, iw * 0.28, y0 + ih * 0.5, 0.013, iw * 0.16, iw * 0.16, 0.006, 'paper', pal[3], 1);
    },
    // 立ち壁(白い仕切り)。厚さ 0.3
    mu_wall(K, P, o) {
      const W = K.body('partition'), w = o.w || 3.4, h = o.h || 2.8;
      P.b(W, 0, 0, 0, w + 0.02, 0.08, 0.32, 'plastic', 0xbdb7ac, [w / 6, 0.08, 0.32]);
      P.b(W, 0, 0.08, 0, w, h - 0.08, 0.3, 'plaster', 0xf6f4ef, [0.25, h / 10, 0.3]);
    },
    // 長いす(黒い革+銀の脚)
    mu_bench(K, P, o) {
      const L = K.body('bench-legs'), w = o.w || 1.9;
      for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) {
        for (const z of [-0.2, 0.2]) P.b(L, x, 0, z, 0.05, 0.36, 0.05, 'chrome', 0xd0d3d6, [0.05, 0.18, 0.05]);
        P.b(L, x, 0.36, 0, 0.05, 0.03, 0.46, 'chrome', 0xd0d3d6, [0.05, 0.03, 0.23]);
      }
      const S = K.body('bench', { snd: 'soft' });
      P.b(S, 0, 0.39, 0, w, 0.12, 0.5, 'fabric', 0x2b2421, [w / 6, 0.12, 0.25]);
      for (let i = 1; i < 6; i++) P.b(S, -w / 2 + i * w / 6, 0.51, 0, 0.03, 0.008, 0.46, 'fabric', 0x1a1513, [0.03, 0.008, 0.23]);
    },
    // ロープの柵(銀の柱+赤いロープ)
    mu_rope(K, P, o) {
      const n = o.n || 3, sp = o.sp || 1.0, x0 = -(n - 1) * sp / 2;
      for (let i = 0; i < n; i++) {
        const S = K.body('post'), x = x0 + i * sp;
        P.b(S, x, 0, 0, 0.26, 0.03, 0.26, 'chrome', 0xc9cbce, [0.13, 0.03, 0.13]);
        P.b(S, x, 0.03, 0, 0.05, 0.88, 0.05, 'chrome', 0xc9cbce, [0.05, 0.22, 0.05]);
        P.b(S, x, 0.91, 0, 0.09, 0.07, 0.09, 'gold', 0xd4a640, 1);
        if (i < n - 1) { const R = K.body('rope', { stick: true }); P.b(R, x + sp / 2, 0.8, 0, sp - 0.05, 0.05, 0.05, 'fabric', 0x8a1c22, [sp / 3, 0.05, 0.05]); }
      }
    },
    // 説明の札(足つき)
    mu_sign(K, P, o) {
      const S = K.body('sign');
      P.b(S, 0, 0, 0, 0.24, 0.02, 0.2, 'metal', 0x2a2b2e, 1);
      P.b(S, 0, 0.02, 0, 0.03, 1.0, 0.03, 'metal', 0x2a2b2e, [0.03, 0.25, 0.03]);
      P.b(S, 0, 1.02, 0, 0.36, 0.26, 0.03, 'plastic', 0xf4f2ec, [0.18, 0.13, 0.03]);
      P.b(S, 0, 1.2, 0.0175, 0.26, 0.02, 0.005, 'paper', 0x3a3a3a, 1);
      P.b(S, 0, 1.1, 0.0175, 0.22, 0.012, 0.005, 'paper', 0x8a8a8a, 1);
    },
  },
  items: [
    // 天窓(小梁のあいだ)
    ['mu_sky', 0, -1.35, 0, { d: 1.26 }], ['mu_sky', 0, -4.35, 0, { d: 1.26 }], ['mu_sky', 0, -7.35, 0, { d: 1.26 }],
    ['mu_sky', 0, -10.35, 0, { d: 1.26 }], ['mu_sky', 0, -13.35, 0, { d: 1.26, w: 2.4 }],
    // 手前: 大きなガラスのショーケース(まん中)と 左右の背の高いガラスの塔のケース
    ['mu_rope', 0, -2.35, 0, { n: 3, sp: 1.15 }],
    ['mu_case', 0, -3.35, 0, { w: 1.7, d: 0.8, hb: 0.8, hg: 0.95, v: ['tall', 'jar', 'bottle'], c: 0 }],
    ['mu_case', -1.55, -3.9, 0, { w: 0.62, d: 0.62, hb: 1.0, hg: 1.25, v: ['tall'], c: 3, cloth: 0x5a1e22 }],
    ['mu_case', 1.55, -3.9, 0, { w: 0.62, d: 0.62, hb: 1.0, hg: 1.25, v: ['bottle'], c: 2, cloth: 0x5a1e22 }],
    // 組み合わさった わくの彫刻
    ['mu_frames', 0, -5.4, 0],
    ['mu_sign', 1.35, -4.75, 0],
    // まん中: ベンチと 吊りオブジェ
    ['mu_bench', 0, -6.95, 0, { w: 1.9 }],
    ['mu_mobile', 0, -6.6, 0],
    // 天井から さげた 幕(左右)
    ['mu_banner', -2.45, -9.4, 0, { c: [0x24478a, 0xe9e4d8] }], ['mu_banner', 2.45, -9.4, 0, { c: [0xb8302a, 0xe9e4d8] }],
    ['mu_tower', -1.95, -8.7, 0],
    ['mu_case', 1.7, -8.4, 0, { w: 1.1, v: ['bowl', 'jar', 'bottle'], c: 2 }],
    ['mu_ped', 1.75, -6.05, 0, { color: 0x2f5d6a, band: 0xd9c27a, h: 0.8 }],
    // 奥の手前: 壁ぎわの台
    ['mu_ped', -2.8, -10.4, 0, { v: 'jar', color: 0x9a4a30, band: 0x1d1d1d, h: 1.1 }],
    ['mu_ped', 2.8, -10.4, 0, { v: 'tall', color: 0xe9ecef, band: 0x2a4a9a, h: 1.1 }],
    // 白い仕切り壁と 大きな絵
    ['mu_wall', 0, -11.6, 0, { w: 3.1, h: 2.9 }],
    ['mu_frame', 0, -11.41, 0, { y: 0.75, w: 2.4, h: 1.7, k: 0 }],
    ['mu_bench', 0, -10.5, 0, { w: 1.6 }],
    // 奥の壁: 高い所の大きな絵(仕切りの上に見える)
    ['mu_frame', 0, -14.56, 0, { y: 3.0, w: 3.0, h: 1.6, k: 3, gold: true }],
    // 横の壁の額
    ['mu_frame', -3.26, -13.0, 1, { y: 1.3, w: 1.6, h: 1.2, k: 1 }],
    ['mu_frame', 3.26, -13.0, 3, { y: 1.3, w: 1.6, h: 1.2, k: 2 }],
    ['mu_frame', -3.26, -8.9, 1, { y: 1.6, w: 1.0, h: 1.3, k: 2, gold: true }],
    ['mu_frame', 3.26, -8.9, 3, { y: 1.6, w: 1.0, h: 1.3, k: 1, gold: true }],
  ],
};
