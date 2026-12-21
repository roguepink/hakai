// 6面「美術館」(v2・エリア5つ)。高い天井・白い壁・天窓の明るい展示室。
//   エリア1 現代美術 → 奥の壁 エリア2 古代の部屋 → 右の壁 エリア3 恐竜の部屋
//   → 左の壁(古代の部屋の左) エリア4 ガラス工芸の部屋 → ふり返って エリア5 入口の大ホール(さいご)。
//   手前から: ガラスのショーケースと大きなつぼ → 赤い大きな輪の彫刻 → ベンチと吊りオブジェ → 大理石の積み木の塔 → 白い仕切り壁の大きな絵 → 奥の高い窓
//   物の名前は mu_ で始める(ほかの面の物と ぶつからないように)
const WHITE = 0xeeebe4, PLINTH = 0xe6e2da;
const GC = [0.15, 0.15, 0.15];   // ケースのガラスの切る大きさ(細かく割れる)
const pickc = (a, i) => a[((i % a.length) + a.length) % a.length];

// 丸い輪切り 1枚 = 奥行き方向に 3本の帯(まん中が広い)で 八角形に近い円。帯は1つのかたまり(点々に見せない)
function disk(K, P, B, cx, y0, cz, r, h, mat, col) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, [w > 0.8 ? w / 2 : w, h, bw * r + 0.002]);
  }
}
// つぼ・器: 下から [半径, 高さ, 色?] を積む(ろくろで回した形)。y0 = 置く高さ。1つの器は 24かたまり以下(倒れても大くずれにしない)
function vase(K, P, cx, y0, cz, prof, color, band, big, mat) {
  const V = K.body('vase', mat === 'bottle' ? { snd: 'glass_fine' } : big ? { snd: 'ceramic_break' } : {});
  let y = y0;
  prof.forEach(([r, h], i) => {
    disk(K, P, V, cx, y, cz, r, h, mat || 'ceramic', band && band.rows.includes(i) ? band.color : color);
    y += h;
  });
  return y;
}
const PROF = {
  jar: [[0.09, 0.03], [0.14, 0.07], [0.165, 0.12], [0.15, 0.06], [0.1, 0.05], [0.065, 0.05], [0.085, 0.02]],
  bottle: [[0.07, 0.03], [0.1, 0.12], [0.085, 0.04], [0.04, 0.1], [0.032, 0.05], [0.048, 0.02]],
  bowl: [[0.06, 0.02], [0.11, 0.03], [0.15, 0.03], [0.17, 0.02]],
  amph: [[0.06, 0.04], [0.09, 0.06], [0.14, 0.1], [0.17, 0.14], [0.15, 0.1], [0.1, 0.06], [0.055, 0.16], [0.08, 0.03]],
  tall: [[0.11, 0.06], [0.18, 0.14], [0.23, 0.22], [0.2, 0.14], [0.13, 0.1], [0.09, 0.12], [0.12, 0.04]],
};

export default {
  id: 'v2-museum', no: 6,
  title: '美術館', sub: '現代美術 → 古代 → 恐竜 → ガラス工芸 → 大ホール',
  color: '#4a4a5a', hp: 1.3, backdrop: 'day',
  dust: { lift: 0.7, alpha: 0.55 },   // 煙は 薄く 明るい色(白い美術館で 黒いかたまりに 見えないように)
  starTime: 15,
  camera: { pos: [0, 1.6, 0.85], look: [0, 2.45, -8], fov: 80 },
  light: { sky: '#fbfaf6', ground: '#c9b79a', skyPower: 0.95, sunPower: 0.35, sunColor: '#fff6e6', sun: [-0.3, 1, 0.2], bg: '#cfd6de',
    points: [{ pos: [0, 4.4, -4.0], color: '#fffaf0', power: 7, distance: 13 }, { pos: [1.5, 3.9, -14.0], color: '#ffe8c8', power: 6, distance: 13 }] },
  spot: { pos: [0, 5.0, -2.0], target: [0, 0.5, -5.5], power: 75, angle: 1.0 },
  blast: 0.62,
  bgm: { tempo: 92, key: 'F', mood: 'elegant' },
  props: {
    // 天窓: 小梁と小梁の間の、天井の板に貼りついた 光る板(壊すと暗くなる)
    mu_sky(K, P, o) {
      const L = K.body('skylight', { stick: true, lamp: true }), d = o.d, w = o.w || 2.8, yy = (o.h || 5.2) - 0.06;
      P.b(L, 0, yy, 0, w, 0.06, d, 'lamp', 0xf6fbff, [0.4, 0.06, d / 3]);
      for (const x of [-w / 2 - 0.04, w / 2 + 0.04]) P.b(L, x, yy - 0.04, 0, 0.08, 0.1, d, 'metal', 0xdcdcd8, [0.08, 0.1, d / 3]);
    },
    // ガラスのショーケース(白い台+ガラスの箱+中の器)。o.hg = ガラスの高さ。角に細い金属のふち
    mu_case(K, P, o) {
      const w = o.w || 0.9, d = o.d || 0.6, hb = o.hb || 0.86, hg = o.hg || 0.8;
      const B = K.body('case');
      P.b(B, 0, 0, 0, w - 0.08, 0.08, d - 0.08, 'plastic', 0x2a2a2c, [w / 3, 0.08, d / 2]);
      P.b(B, 0, 0.08, 0, w, hb - 0.1, d, 'plaster', WHITE, [0.24, 0.2, 0.3]);
      P.b(B, 0, hb - 0.02, 0, w + 0.02, 0.02, d + 0.02, 'wood', 0xdedad2, [w / 3, 0.02, d / 2]);
      P.b(B, 0, hb, 0, w - 0.06, 0.03, d - 0.06, 'fabric', o.cloth || 0x2a2f3a, [w / 3, 0.03, d / 2]);   // 中の 紺の布
      const G = K.body('case-glass', { shatter: true, stick: true, snd: 'glass_big', crack: false, whole: true });   // 弾が 通ったら(中の物を ねらっても)ケースの ガラスが まるごと 割れる
      const y = hb;
      P.b(G, 0, y, d / 2 - 0.01, w, hg, 0.02, 'glass', 0xe8f4fa, GC);
      P.b(G, 0, y, -d / 2 + 0.01, w, hg, 0.02, 'glass', 0xe8f4fa, GC);
      P.b(G, -w / 2 + 0.01, y, 0, 0.02, hg, d - 0.04, 'glass', 0xe8f4fa, GC);
      P.b(G, w / 2 - 0.01, y, 0, 0.02, hg, d - 0.04, 'glass', 0xe8f4fa, GC);
      P.b(G, 0, y + hg, 0, w, 0.02, d, 'glass', 0xe8f4fa, GC);
      // ガラスの角の 金属のふち(ガラスが割れると 支えを失って 落ちる)
      const E = K.body('case-edge', { stick: true, snd: 'metal' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(E, sx * (w / 2 - 0.005), y, sz * (d / 2 - 0.005), 0.022, hg + 0.02, 0.022, 'chrome', 0xc9ccd0, [0.022, hg / 2, 0.022]);
      for (const sz of [-1, 1]) P.b(E, 0, y + hg, sz * (d / 2 - 0.005), w, 0.024, 0.022, 'chrome', 0xc9ccd0, [w / 2, 0.024, 0.022]);
      // 小さな名札
      const T = K.body('label'); P.b(T, w * 0.32, y + 0.03, d / 2 - 0.08, 0.12, 0.02, 0.06, 'paper', 0xf6f4ee, 1);
      (o.v || ['jar', 'bowl']).forEach((k, i, a) => {
        const x = a.length === 1 ? 0 : -w / 2 + (i + 0.5) * w / a.length;
        vase(K, P, x, y + 0.03, -0.04, PROF[k], pickc(o.cols || [0x9fc4b0, 0xe9ecef, 0x9a4a30, 0x2d3a5a, 0xd8c8a4], (o.c || 0) + i), { rows: [3], color: pickc(o.bands || [0x2a4a9a, 0x6a3020, 0xc9a24a], (o.c || 0) + i) }, false, o.mat);
      });
    },
    // 白い台と 大きなつぼ
    mu_ped(K, P, o) {
      const B = K.body('pedestal'), h = o.h || 1.0;
      P.b(B, 0, 0, 0, 0.56, h, 0.56, 'plaster', PLINTH, [0.28, h / 4, 0.28]);
      P.b(B, 0, h, 0, 0.6, 0.04, 0.6, 'wood', WHITE, [0.3, 0.04, 0.3]);
      vase(K, P, 0, h + 0.04, 0, PROF[o.v || 'tall'], o.color || 0x2f5d6a, { rows: [3], color: o.band || 0xd9c27a }, true, o.mat);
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
      const B = K.body('banner', { stick: true, snd: 'soft', landSnd: 'soft' }), w = o.w || 1.1, h = o.h || 2.4, top = o.top || 5.2;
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
    // ===== 古代の部屋(エリア2) =====
    // 石の門(2本の柱+上の横石+段々の三角屋根)。柱を折ると 上の石が 落ちる
    mu_gate(K, P, o) {
      const w = o.w || 2.6, h = o.h || 2.5, c = 0xd6c49e, cd = 0xb09c74;
      const S = K.body('gate-step');
      P.b(S, 0, 0, 0, w + 0.9, 0.14, 1.0, 'stone', cd, [0.5, 0.14, 0.5]);
      P.b(S, 0, 0.14, 0, w + 0.6, 0.12, 0.8, 'stone', c, [0.5, 0.12, 0.4]);
      const y0 = 0.26;
      for (const sx of [-1, 1]) {
        const C = K.body('column', { snd: 'marble_crack', landSnd: 'heavy_land' }), x = sx * w / 2;
        P.b(C, x, y0, 0, 0.6, 0.16, 0.6, 'stone', cd, [0.3, 0.16, 0.3]);
        P.b(C, x, y0 + 0.16, 0, 0.44, h - 0.36, 0.44, 'stone', c, [0.44, 0.33, 0.44]);
        for (const dx of [-0.13, 0, 0.13]) P.b(C, x + dx, y0 + 0.22, 0.2275, 0.04, h - 0.48, 0.015, 'stone', cd, [0.04, 0.33, 0.015]);   // 縦のみぞ
        P.b(C, x, y0 + h - 0.2, 0, 0.62, 0.2, 0.62, 'stone', cd, [0.31, 0.2, 0.31]);
      }
      const L = K.body('lintel', { snd: 'marble_crack', landSnd: 'heavy_land' }), yl = y0 + h;
      P.b(L, 0, yl, 0, w + 0.8, 0.4, 0.66, 'stone', c, [0.42, 0.4, 0.33]);
      P.b(L, 0, yl + 0.4, 0, w + 1.0, 0.1, 0.74, 'stone', cd, [0.5, 0.1, 0.37]);
      [[w + 0.4, 0.2], [w - 0.4, 0.2], [w - 1.2, 0.2], [w - 2.0, 0.18]].forEach(([ww, hh], i) => { if (ww > 0.3) P.b(L, 0, yl + 0.5 + i * 0.2, 0, ww, hh, 0.6, 'stone', c, [0.42, hh, 0.3]); });
      for (let i = 0; i < 5; i++) P.b(L, -w / 2 - 0.2 + (i + 0.5) * (w + 0.4) / 5, yl + 0.1, 0.3375, 0.22, 0.2, 0.015, 'stone', cd, 1);   // 横石の 四角の飾り
    },
    // 石のオベリスク(下から細くなる柱+金の先)。前の面に 彫った しるし
    mu_obelisk(K, P, o) {
      const c = o.c || 0xcfbf9a, cd = 0x8a7a5a;
      const S = K.body('ob-base');
      P.b(S, 0, 0, 0, 0.9, 0.3, 0.9, 'stone', 0x9a8a6a, [0.45, 0.3, 0.45]);
      P.b(S, 0, 0.3, 0, 0.72, 0.12, 0.72, 'stone', c, [0.36, 0.12, 0.36]);
      const O = K.body('obelisk', { snd: 'marble_crack', landSnd: 'heavy_land' });
      let y = 0.42;
      [0.52, 0.48, 0.44, 0.40, 0.36, 0.32].forEach((s, i) => {
        P.b(O, 0, y, 0, s, 0.5, s, 'plaster', c, [s, 0.5, s]);
        const f = s / 2 + 0.0075;
        P.b(O, 0, y + 0.06, f, s * 0.7, 0.025, 0.015, 'stone', cd, 1);
        P.b(O, -s * 0.18, y + 0.14, f, 0.1, 0.12, 0.015, 'stone', cd, 1);
        P.b(O, s * 0.18, y + 0.14, f, 0.06, 0.26, 0.015, 'stone', cd, 1);
        P.b(O, -s * 0.18, y + 0.32, f, 0.12, 0.04, 0.015, 'stone', i % 2 ? 0x2a4a7a : cd, 1);
        y += 0.5;
      });
      P.b(O, 0, y, 0, 0.24, 0.14, 0.24, 'gold', 0xc9a24a, 1);
      P.b(O, 0, y + 0.14, 0, 0.12, 0.1, 0.12, 'gold', 0xc9a24a, 1);
    },
    // 石碑(台+石の板。前に 彫った文字のような 横の線)
    mu_stele(K, P, o) {
      const c = 0x9a9488, cd = 0x5a564e;
      const S = K.body('stele-base'); P.b(S, 0, 0, 0, 1.2, 0.24, 0.55, 'stone', 0x7a746a, [0.4, 0.24, 0.28]);
      const T = K.body('stele', { snd: 'marble_crack', landSnd: 'heavy_land' });
      P.b(T, 0, 0.24, 0, 0.95, 1.55, 0.22, 'plaster', c, [0.32, 0.31, 0.22]);
      P.b(T, 0, 1.79, 0, 0.75, 0.12, 0.22, 'plaster', c, [0.38, 0.12, 0.22]);
      P.b(T, 0, 1.91, 0, 0.45, 0.08, 0.22, 'plaster', c, [0.45, 0.08, 0.22]);
      for (let i = 0; i < 9; i++) P.b(T, ((i * 7) % 3 - 1) * 0.03, 0.45 + i * 0.13, 0.1175, 0.66 - (i % 3) * 0.06, 0.03, 0.015, 'stone', cd, 1);
      P.b(T, 0, 1.62, 0.1175, 0.22, 0.12, 0.015, 'stone', 0xb09a5a, 1);
    },
    // 大きな甕(低い石の台の上)
    mu_kame(K, P, o) {
      const S = K.body('kame-base'); P.b(S, 0, 0, 0, 0.75, 0.12, 0.75, 'stone', 0x8a7a62, [0.38, 0.12, 0.38]);
      vase(K, P, 0, 0.12, 0, [[0.16, 0.05], [0.24, 0.1], [0.31, 0.2], [0.34, 0.2], [0.3, 0.14], [0.2, 0.08], [0.15, 0.08], [0.19, 0.04]], o.color || 0x8a4a2a, { rows: [3, 4], color: o.band || 0x2a1a12 }, true);
    },
    // 倒れた柱のかけら
    mu_colfrag(K, P, o) {
      const c = 0xcbb894, cd = 0xa8946e;
      const A = K.body('drum', { snd: 'marble_crack' }); P.b(A, 0, 0, 0, 0.5, 0.48, 1.0, 'stone', c, [0.5, 0.48, 0.34]);
      for (const dy of [0.12, 0.24, 0.36]) P.b(A, 0.2575, dy, 0, 0.015, 0.04, 0.9, 'stone', cd, [0.015, 0.04, 0.3]);
      const B = K.body('capital', { snd: 'marble_crack' }); P.b(B, 0.75, 0, -0.35, 0.66, 0.22, 0.66, 'stone', cd, [0.33, 0.22, 0.33]);
      const C = K.body('drum2', { snd: 'marble_crack' }); P.b(C, 0.72, 0, 0.45, 0.42, 0.62, 0.42, 'stone', c, [0.42, 0.31, 0.42]);
    },
    // 壁の 石のレリーフ(もようの彫られた板)。奥の壁に 貼りつく
    mu_relief(K, P, o) {
      const R = K.body('relief', { stick: true, snd: 'marble_crack' }), w = o.w || 3.4, h = o.h || 1.6, y = o.y || 1.1, c = 0xc8b48a, cd = 0x9a845e;
      P.b(R, 0, y, 0, w, h, 0.08, 'stone', c, [0.42, 0.4, 0.08]);
      const f = 0.04 + 0.0075;
      P.b(R, 0, y + 0.06, f, w - 0.12, 0.05, 0.015, 'stone', cd, [0.5, 0.05, 0.015]);
      P.b(R, 0, y + h - 0.11, f, w - 0.12, 0.05, 0.015, 'stone', cd, [0.5, 0.05, 0.015]);
      for (let i = 0; i < 11; i++) {   // 上下の ぎざぎざ
        const x = -w / 2 + 0.22 + i * (w - 0.44) / 10;
        P.b(R, x, y + 0.13, f, 0.12, 0.12, 0.015, 'stone', cd, 1);
        P.b(R, x, y + h - 0.27, f, 0.12, 0.12, 0.015, 'stone', cd, 1);
      }
      for (let i = 0; i < 4; i++) {   // まん中の 大きな丸(四角を重ねて)と 線
        const x = -w / 2 + w * (i + 0.5) / 4, yc = y + h / 2;
        P.b(R, x, yc - 0.22, f, 0.26, 0.44, 0.015, 'stone', i % 2 ? 0x2a5a6a : 0xb0603a, 1);
        P.b(R, x, yc - 0.13, f, 0.44, 0.26, 0.015, 'stone', i % 2 ? 0x2a5a6a : 0xb0603a, 1);
        P.b(R, x, yc - 0.06, f + 0.006, 0.12, 0.12, 0.027, 'gold', 0xc9a24a, 1);
      }
    },
    // ===== 恐竜の部屋(エリア3) =====
    // 首の長い恐竜の骨(台つき)。ローカルの +z が 頭。首は ななめ上に のび、頭は 天井からの ワイヤーで つるす
    mu_dino(K, P, o) {
      const BONE = 0xe0d4b4, BONE2 = 0xc9b994, m = 'plaster', H = o.top || 8.4;
      const D = K.body('dino-base', { cnt: false });   // 採点10回目: かたい石の台(かたさ3.9)の さいごの1個に 遅い人が 16.7秒かかった → 台は 数えない
      P.b(D, 0, 0, -0.3, 2.6, 0.3, 6.0, 'stone', 0x34302e, [0.52, 0.3, 0.53]);
      P.b(D, 0, 0.3, -0.3, 2.4, 0.05, 5.8, 'stone', 0x4a4440, [0.6, 0.05, 0.62]);
      const y0 = 0.35;
      for (const z of [1.25, -1.3]) for (const x of [-0.55, 0.55]) {
        const L = K.body('dino-leg', { snd: 'marble_crack' });
        P.b(L, x, y0, z + 0.08, 0.34, 0.08, 0.46, m, BONE2, [0.17, 0.08, 0.23]);
        P.b(L, x, y0 + 0.08, z, 0.16, 0.9, 0.18, m, BONE, [0.16, 0.3, 0.18]);
        P.b(L, x, y0 + 0.98, z, 0.22, 0.16, 0.24, m, BONE2, 1);
        P.b(L, x, y0 + 1.14, z, 0.24, 0.86, 0.26, m, BONE, [0.24, 0.29, 0.26]);
      }
      const T = K.body('dino-body', { snd: 'marble_crack', landSnd: 'heavy_land' });
      P.b(T, 0, 2.35, -1.3, 1.3, 0.28, 0.7, m, BONE2, [0.33, 0.28, 0.35]);   // こし
      P.b(T, 0, 2.35, 1.25, 1.2, 0.28, 0.6, m, BONE2, [0.3, 0.28, 0.3]);     // かた
      P.b(T, 0, 2.63, 0, 0.26, 0.24, 3.7, m, BONE, [0.26, 0.24, 0.31]);     // せぼね
      for (let z = -1.65; z < 1.7; z += 0.3) P.b(T, 0, 2.87, z, 0.05, 0.2, 0.1, m, BONE2, 1);
      for (let i = 0; i < 7; i++) {   // あばら骨
        const z = -0.75 + i * 0.25, len = 0.95 - Math.abs(z) * 0.25;
        for (const sx of [-1, 1]) {
          P.b(T, sx * 0.32, 2.55, z, 0.44, 0.13, 0.07, m, BONE, 1);
          P.b(T, sx * 0.5, 2.55 - len, z, 0.07, len, 0.07, m, BONE, [0.07, len / 2, 0.07]);
          P.b(T, sx * 0.4, 2.5 - len, z, 0.22, 0.07, 0.07, m, BONE, 1);
        }
      }
      const N = K.body('dino-neck', { stick: true, snd: 'marble_crack', landSnd: 'heavy_land' });
      for (let i = 0; i < 13; i++) {
        const t = i / 12, s = 0.28 - 0.1 * t;
        P.b(N, 0, 2.5 + 2.8 * t, 1.75 + 0.45 * t, s, 0.28, s, m, i % 2 ? BONE2 : BONE, 1);
      }
      P.b(N, 0, 5.25, 2.45, 0.32, 0.26, 0.56, m, BONE, [0.16, 0.13, 0.28]);   // 頭
      P.b(N, 0, 5.28, 2.85, 0.22, 0.18, 0.3, m, BONE, 1);                    // 鼻先
      P.b(N, 0, 5.18, 2.53, 0.26, 0.09, 0.62, m, BONE2, [0.26, 0.09, 0.31]); // あご
      for (const sx of [-1, 1]) P.b(N, sx * 0.1675, 5.36, 2.37, 0.015, 0.08, 0.1, 'plastic', 0x2a2420, 1);   // 目の穴
      const C = K.body('dino-wire', { stick: true, snd: 'metal' });
      P.b(C, 0, 5.51, 2.45, 0.03, H - 5.51, 0.03, 'metal', 0x9a9ca0, [0.03, 0.6, 0.03]);
      const Tl = K.body('dino-tail', { stick: true, snd: 'marble_crack', landSnd: 'heavy_land' });
      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        P.b(Tl, 0, 2.6 - 1.5 * t, -1.8 - 1.5 * t, 0.26 - 0.16 * t, 0.26 - 0.08 * t, 0.26, m, i % 2 ? BONE2 : BONE, 1);
      }
    },
    // 空を飛ぶ恐竜の骨(天井から 2本のワイヤーで つるす)。翼は 左右に 大きく 広がる
    mu_ptero(K, P, o) {
      const BONE = 0xe6dcc0, m = 'plaster', Y = o.hy || 6.6, H = o.top || 8.4;
      const B = K.body('ptero', { stick: true, snd: 'marble_crack', landSnd: 'heavy_land' });
      P.b(B, 0, Y, 0, 0.14, 0.12, 0.8, m, BONE, [0.14, 0.12, 0.27]);
      P.b(B, 0, Y + 0.04, 0.5, 0.09, 0.09, 0.25, m, BONE, 1);
      P.b(B, 0, Y + 0.04, 0.85, 0.12, 0.12, 0.5, m, BONE, [0.12, 0.12, 0.25]);
      P.b(B, 0, Y + 0.06, 1.3, 0.06, 0.06, 0.45, m, BONE, [0.06, 0.06, 0.22]);
      P.b(B, 0, Y + 0.16, 0.65, 0.04, 0.12, 0.35, m, 0xc9b994, 1);
      for (const sx of [-1, 1]) {
        P.b(B, sx * 0.5, Y + 0.02, 0.15, 0.86, 0.07, 0.08, m, BONE, [0.29, 0.07, 0.08]);
        P.b(B, sx * 0.95, Y, 0.15, 0.1, 0.1, 0.1, m, 0xc9b994, 1);
        P.b(B, sx * 1.6, Y + 0.03, 0.1, 1.3, 0.05, 0.06, m, BONE, [0.33, 0.05, 0.06]);
        P.b(B, sx * 2.2, Y + 0.02, -0.03, 0.05, 0.04, 0.28, m, BONE, 1);
        P.b(B, sx * 1.25, Y + 0.02, -0.15, 1.9, 0.035, 0.04, m, BONE, [0.32, 0.035, 0.04]);
        P.b(B, sx * 0.05, Y - 0.25, -0.3, 0.04, 0.25, 0.04, m, BONE, 1);
        P.b(B, sx * 0.56, Y + 0.005, -0.3, 0.98, 0.04, 0.8, 'paper', 0xa88a68, [0.33, 0.04, 0.4]);   // 翼の まく
        P.b(B, sx * 1.6, Y + 0.005, -0.15, 1.18, 0.04, 0.5, 'paper', 0xa88a68, [0.3, 0.04, 0.25]);
      }
      const C = K.body('ptero-wire', { stick: true, snd: 'metal' });
      for (const cz of [-0.25, 0.25]) P.b(C, 0, Y + 0.12, cz, 0.025, H - Y - 0.12, 0.025, 'metal', 0x9a9ca0, [0.025, 0.5, 0.025]);
    },
    // 2階の 見下ろし通路(壁から出た床+ガラスの手すり)。ローカルの -x が 部屋の内側
    mu_balcony(K, P, o) {
      const d = o.d || 7.0, y = o.hy || 4.0;
      const S = K.body('balcony', { stick: true, snd: 'concrete' });
      P.b(S, 0, y, 0, 1.4, 0.2, d, 'concrete', 0xe8e4dc, [0.35, 0.2, 0.5]);
      P.b(S, -0.7075, y + 0.02, 0, 0.015, 0.14, d, 'metal', 0x8a8c90, [0.015, 0.14, 0.5]);
      const G = K.body('balcony-glass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, -0.66, y + 0.2, 0, 0.022, 0.95, d - 0.1, 'glass', 0xd8ecf4, [0.022, 0.19, 0.2]);
      const R = K.body('handrail', { stick: true, snd: 'metal' });
      P.b(R, -0.66, y + 1.15, 0, 0.07, 0.05, d, 'chrome', 0xc9ccd0, [0.07, 0.05, 0.5]);
      for (let i = 0; i <= 5; i++) P.b(R, -0.66, y + 0.2, -d / 2 + 0.05 + i * (d - 0.1) / 5, 0.05, 0.95, 0.05, 'chrome', 0xc9ccd0, [0.05, 0.32, 0.05]);
    },
    // ガラスケースの中の 恐竜の頭の骨(台つき)
    mu_skull(K, P, o) {
      const B = K.body('skull-ped'), hb = 1.0, w = 1.0, d = 0.75, hg = 0.7;
      P.b(B, 0, 0, 0, w, hb, d, 'plaster', WHITE, [0.25, 0.25, 0.25]);
      P.b(B, 0, hb, 0, w - 0.06, 0.03, d - 0.06, 'fabric', 0x2a2f3a, [w / 3, 0.03, d / 2]);
      const y = hb + 0.03, S = K.body('skull', { snd: 'marble_crack' }), BO = 0xd8cca8, BD = 0xb8a880;
      P.b(S, 0, y, 0, 0.5, 0.06, 0.3, 'plaster', BD, [0.25, 0.06, 0.3]);            // 下あご
      P.b(S, -0.05, y + 0.06, 0, 0.6, 0.1, 0.3, 'plaster', 0xf2eee2, [0.15, 0.1, 0.3]);   // 歯の列
      P.b(S, -0.03, y + 0.16, 0, 0.66, 0.2, 0.32, 'plaster', BO, [0.22, 0.2, 0.32]);  // 上あご
      P.b(S, 0.12, y + 0.36, 0, 0.36, 0.14, 0.28, 'plaster', BO, [0.18, 0.14, 0.28]); // 頭のてっぺん
      for (const sz of [-1, 1]) P.b(S, 0.12, y + 0.22, sz * 0.1675, 0.12, 0.1, 0.015, 'plastic', 0x2a2420, 1);   // 目の穴
      const G = K.body('skull-glass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, 0, hb, d / 2 - 0.01, w, hg, 0.02, 'glass', 0xe8f4fa, GC);
      P.b(G, 0, hb, -d / 2 + 0.01, w, hg, 0.02, 'glass', 0xe8f4fa, GC);
      P.b(G, -w / 2 + 0.01, hb, 0, 0.02, hg, d - 0.04, 'glass', 0xe8f4fa, GC);
      P.b(G, w / 2 - 0.01, hb, 0, 0.02, hg, d - 0.04, 'glass', 0xe8f4fa, GC);
      P.b(G, 0, hb + hg, 0, w, 0.02, d, 'glass', 0xe8f4fa, GC);
    },
    // ===== ガラス工芸の部屋(エリア4) =====
    // 色ガラスの器の 壁の棚(紺の背板・銀の柱・ガラスの棚板4段・上に 明かりの帯)。棚板が 割れると 器が 落ちる
    mu_gshelf(K, P, o) {
      const w = o.w || 2.2, d = 0.42, H = 2.6;
      const F = K.body('gshelf', { stick: true, snd: 'metal' });
      P.b(F, 0, 0, -d / 2 + 0.02, w, H, 0.04, 'plaster', 0x1c2230, [w / 4, H / 5, 0.04]);
      P.b(F, 0, 0, 0, w, 0.12, d, 'plastic', 0x15181e, [w / 4, 0.12, d]);
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.02), 0.12, 0, 0.04, H - 0.12, d, 'chrome', 0xc9ccd0, [0.04, (H - 0.12) / 4, d]);
      P.b(F, 0, H - 0.04, 0, w, 0.04, d, 'chrome', 0xc9ccd0, [w / 4, 0.04, d]);
      P.b(F, 0, H - 0.07, 0.05, w - 0.1, 0.03, 0.05, 'led', 0xfff2d8, [w / 4, 0.03, 0.05]);
      const pal = [0xd8402a, 0xf0a030, 0x2a7ad0, 0x30b07a, 0x9a3ad0, 0xf0d040, 0x2ac0c8];
      const n = Math.max(3, Math.round(w / 0.36));
      [0.6, 1.08, 1.56, 2.02].forEach((y, r) => {
        const G = K.body('gshelf-glass', { shatter: true, stick: true, snd: 'glass_big' });
        P.b(G, 0, y, 0.01, w - 0.05, 0.02, d - 0.06, 'glass', 0xe0f0f6, [0.3, 0.02, 0.36]);
        for (let i = 0; i < n; i++) {
          const V = K.body('gvase', { snd: 'glass_fine' }), x = -w / 2 + 0.06 + (i + 0.5) * (w - 0.12) / n, c = pal[(i * 3 + r * 2) % pal.length], k = (i + r) % 3, y0 = y + 0.02;
          if (k === 0) { P.b(V, x, y0, 0, 0.1, 0.26, 0.1, 'bottle', c, 1); P.b(V, x, y0 + 0.26, 0, 0.045, 0.1, 0.045, 'bottle', c, 1); }
          else if (k === 1) { P.b(V, x, y0, 0, 0.12, 0.04, 0.12, 'bottle', c, 1); P.b(V, x, y0 + 0.04, 0, 0.24, 0.08, 0.24, 'bottle', c, 1); }
          else { P.b(V, x, y0, 0, 0.15, 0.22, 0.15, 'bottle', c, 1); P.b(V, x, y0 + 0.22, 0, 0.19, 0.05, 0.19, 'bottle', pal[(i + 4) % pal.length], 1); }
        }
      });
    },
    // 色ガラスの 立方体を ずらして 積んだ塔(1つずつ まるごと 割れる・下が割れると 上が落ちる)
    mu_gtower(K, P, o) {
      const S = K.body('gtower-base');
      P.b(S, 0, 0, 0, 1.0, 0.5, 1.0, 'plaster', 0x1c2230, [0.33, 0.25, 0.33]);
      P.b(S, 0, 0.5, 0, 1.04, 0.04, 1.04, 'chrome', 0xc9ccd0, [0.35, 0.04, 0.35]);
      P.b(S, 0, 0.3, 0.51, 0.7, 0.05, 0.02, 'led', 0x9ad8ff, [0.35, 0.05, 0.02]);
      let y = 0.54;
      [[0.8, 0.05, 0x1a8ad8], [0.68, -0.08, 0xd83a7a], [0.58, 0.1, 0x2ab84a], [0.48, -0.06, 0xe8a810], [0.38, 0.07, 0x3a4ae0], [0.3, 0, 0xe85a18]].forEach(([s, ox, c], i) => {
        // 採点10回目: すきとおった 'bottle' だと ぼやけた おばけに見えた → つやのある 不透明な色ガラス+光る ふち
        const C = K.body('gcube', { shatter: true, snd: 'glass_big', landSnd: 'glass_fine' }), oz = i % 2 ? 0.05 : -0.05, e = 0.035, h = s / 2 - e / 2 + 0.004;
        const lt = (((c >> 16 & 255) + 255) >> 1 << 16) | (((c >> 8 & 255) + 255) >> 1 << 8) | ((c & 255) + 255) >> 1;   // ふちは 白に 近い 明るい色
        P.b(C, ox, y, oz, s, s, s, 'ceramic', c, [s / 3, s / 3, s / 3]);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(C, ox + sx * h, y, oz + sz * h, e, s, e, 'neon', lt, [e, s / 2, e]);   // たての ふち4本
        for (const sz of [-1, 1]) P.b(C, ox, y + s - e, oz + sz * h, s, e, e, 'neon', lt, [s / 2, e, e]);   // 上の ふち(前と うしろ)
        for (const sx of [-1, 1]) P.b(C, ox + sx * h, y + s - e, oz, e, e, s, 'neon', lt, [e, e, s / 2]);   // 上の ふち(左右)
        y += s;
      });
    },
    // 天井から つるした 色ガラスの シャンデリア(光る段の板 5枚・ふちから 色ガラスの しずくが さがる)
    //   o.big = 大ホールの 金と すきとおったガラスの 大シャンデリア
    mu_gart(K, P, o) {
      const big = !!o.big, top = o.top;
      const A = K.body(big ? 'bigchand' : 'gart', { stick: true, lamp: true, landSnd: 'chandelier', snd: big ? 'glass_small' : 'glass_fine' });
      const rs = o.rings || [0.45, 0.75, 0.95, 0.8, 0.5], gap = big ? 0.4 : 0.36, ch = o.chain || 0.6;
      const y1 = top - ch, yb = y1 - (rs.length - 1) * gap - 0.05;
      const pal = big ? [0xf4f8ff, 0xe8f2ff, 0xfff4e0] : [0xe0482a, 0xf0a030, 0x2a8ad8, 0x9a3ad0, 0x30b880, 0xf0d040];
      for (const x of big ? [-0.5, 0.5] : [0]) for (const z of big ? [0] : [0]) P.b(A, x, y1, z, 0.08, top - y1, 0.08, big ? 'gold' : 'chrome', big ? 0xc9a24a : 0xc9ccd0, [0.08, 0.3, 0.08]);
      if (big) P.b(A, 0, y1 - 0.04, 0, 1.1, 0.06, 0.1, 'gold', 0xc9a24a, [0.3, 0.06, 0.1]);
      P.b(A, 0, yb - 0.25, 0, 0.1, y1 - yb + 0.25, 0.1, big ? 'gold' : 'chrome', big ? 0xc9a24a : 0xc9ccd0, [0.1, 0.3, 0.1]);   // まん中の柱(段を つらぬく)
      P.b(A, 0, yb - 0.45, 0, 0.22, 0.22, 0.22, big ? 'glass' : 'bottle', big ? 0xf4f8ff : 0xf0a030, 1);   // 下の玉
      if (!big) P.b(A, 0, y1 - 0.05 - gap * 2 + 0.05, 0, 0.36, gap - 0.05, 0.36, 'lamp', 0xfff0d0, [0.18, 0.15, 0.18]);   // まん中の 光る芯
      rs.forEach((r, k) => {
        const y = y1 - k * gap - 0.05;
        if (big) {   // 大シャンデリア: 金の 四角い輪+十字。ふちに ガラスの玉の すだれ(長さを 変えて 下へ ふくらむ)・ろうそく
          const GD = 0xd4a640;
          for (const s of [-1, 1]) { P.b(A, 0, y, s * r, 2 * r + 0.05, 0.05, 0.05, 'gold', GD, [0.3, 0.05, 0.05]); P.b(A, s * r, y, 0, 0.05, 0.05, 2 * r, 'gold', GD, [0.05, 0.05, 0.3]); }
          P.b(A, 0, y, 0, 2 * r, 0.05, 0.05, 'gold', GD, [0.3, 0.05, 0.05]); P.b(A, 0, y, 0, 0.05, 0.05, 2 * r, 'gold', GD, [0.05, 0.05, 0.3]);
          const m = Math.max(3, Math.round(2 * r / 0.17));
          for (let i = 0; i <= m; i++) for (const s of [-1, 1]) for (const ax of [0, 1]) {
            if (ax === 1 && (i === 0 || i === m)) continue;   // 角は 1回だけ
            const u = -r + i * 2 * r / m, x = ax ? s * r : u, z = ax ? u : s * r, c = (i + k) % 4;
            const L = 0.16 + ((i * 7 + k * 3) % 5) * 0.05 + (Math.abs(u) < r * 0.5 ? 0.08 : 0);   // まん中ほど 長く さがる
            P.b(A, x, y - L + 0.02, z, 0.018, L, 0.018, 'chrome', 0xe8e0c8, 1);   // 細い 糸
            P.b(A, x, y - L - 0.07, z, 0.09, 0.09, 0.09, c === 3 ? 'bottle' : 'glass', c === 3 ? 0xfff0c8 : 0xf4f8ff, 1);   // ガラスの玉
            if (i % 3 === 0) P.b(A, x, y + 0.04, z, 0.05, 0.12, 0.05, 'lamp', 0xfff0c8, 1);
          }
          return;
        }
        disk(K, P, A, 0, y, 0, r, 0.05, 'chrome', 0x6a707a);
        const n = Math.round(r * (big ? 15 : 12)), L = big ? 0.3 : 0.3;
        for (let i = 0; i < n; i++) {
          const a = (i + k * 0.5) / n * Math.PI * 2, rr = r * 0.86;
          P.b(A, Math.cos(a) * rr, y - L + 0.02, Math.sin(a) * rr, 0.14, L, 0.14, i % 2 ? 'neon' : 'bottle', pal[(i + k) % pal.length], 1);
          if (big && i % 3 === 0) P.b(A, Math.cos(a) * r * 0.7, y + 0.04, Math.sin(a) * r * 0.7, 0.06, 0.14, 0.06, 'lamp', 0xfff0c8, 1);   // ろうそくの 明かり
        }
      });
    },
    // 台の上の 大きな ガラスの鉢(台の上に 光る帯)
    mu_gbowl(K, P, o) {
      const B = K.body('gbowl-ped'), h = o.h || 0.9;
      P.b(B, 0, 0, 0, 0.6, h, 0.6, 'plaster', 0x1c2230, [0.3, h / 3, 0.3]);
      P.b(B, 0, h, 0, 0.64, 0.04, 0.64, 'led', 0xfff2d8, [0.32, 0.04, 0.32]);
      vase(K, P, 0, h + 0.04, 0, PROF[o.v || 'bowl'].map(([r, hh]) => [r * (o.s || 1.6), hh * (o.s || 1.6)]), o.color || 0x2a8ad8, { rows: [2], color: o.band || 0xf0d040 }, true, 'bottle');
    },
    // 天井から さげた 小さな 色ガラスの ランプ(細い棒+色ガラスの かさ+光る 玉)
    mu_gpend(K, P, o) {
      const L = K.body('gpend', { stick: true, lamp: true, snd: 'glass_fine', landSnd: 'glass_small' }), top = o.top || 4.6, len = o.len || 1.3, c = o.color || 0xe0482a;
      P.b(L, 0, top - len, 0, 0.025, len, 0.025, 'chrome', 0xc9ccd0, [0.025, len / 2, 0.025]);
      P.b(L, 0, top - len - 0.06, 0, 0.16, 0.08, 0.16, 'bottle', c, 1);
      P.b(L, 0, top - len - 0.2, 0, 0.3, 0.15, 0.3, 'bottle', c, 1);
      P.b(L, 0, top - len - 0.27, 0, 0.12, 0.08, 0.12, 'lamp', 0xfff0d0, 1);
    },
    // 低い 展示台(紺の台・光る ふち・ガラスの 文鎮を 5つ 並べる)。画面の手前の床を うめる
    mu_glow(K, P, o) {
      const w = o.w || 1.8, d = 0.7, h = 0.34;
      const B = K.body('glow-plinth', { snd: 'wood' });
      P.b(B, 0, 0, 0, w, h, d, 'plaster', 0x2a3248, [w / 4, h, d / 2]);
      P.b(B, 0, h, 0, w + 0.04, 0.03, d + 0.04, 'wood', 0x3a2a22, [w / 4, 0.03, d / 2]);
      P.b(B, 0, h - 0.06, d / 2 + 0.005, w - 0.1, 0.03, 0.02, 'led', 0x9ad8ff, [w / 4, 0.03, 0.02]);
      const pal = [0x2a8ad8, 0xe0482a, 0x30b880, 0xf0d040, 0x9a3ad0];
      for (let i = 0; i < 5; i++) {
        const V = K.body('paperweight', { snd: 'glass_fine' }), x = -w / 2 + (i + 0.5) * w / 5, zz = i % 2 ? 0.12 : -0.1, s = 0.16 + (i % 3) * 0.04;
        P.b(V, x, h + 0.03, zz, s, s * 0.7, s, 'bottle', pal[i], 1);
        P.b(V, x, h + 0.03 + s * 0.7, zz, s * 0.6, s * 0.3, s * 0.6, 'bottle', pal[(i + 2) % 5], 1);
      }
    },
    // 壁の 色ガラスの 大皿(まるい 皿を 横の帯4本で。まん中に ちがう色の 玉)。当たると まるごと 割れる
    mu_gplate(K, P, o) {
      const r = o.r || 0.42, c = o.color || 0x2a8ad8;
      const F = K.body('gplate-hook', { stick: true, snd: 'metal' });
      P.b(F, 0, r - 0.04, -0.03, 0.12, 0.08, 0.04, 'chrome', 0xc9ccd0, 1);
      const G = K.body('gplate', { shatter: true, stick: true, snd: 'glass_big' });
      for (const [yc, hw] of [[-0.75, 0.62], [-0.25, 0.97], [0.25, 0.97], [0.75, 0.62]]) P.b(G, 0, yc * r - 0.25 * r, 0, 2 * r * hw, 0.5 * r + 0.004, 0.03, 'bottle', c, [r * hw, 0.5 * r, 0.03]);
      P.b(G, 0, -0.25 * r, 0.02, 0.5 * r, 0.5 * r, 0.02, 'bottle', o.band || 0xf0d040, 1);
    },
    // ===== 入口の大ホール(エリア5) =====
    // 壁の 金の 燭台(光る ろうそく2本)
    mu_sconce(K, P, o) {
      const L = K.body('sconce', { stick: true, lamp: true, snd: 'gold_clang' });
      P.b(L, 0, 0, 0.02, 0.14, 0.3, 0.04, 'gold', 0xd4a640, 1);
      P.b(L, 0, 0.08, 0.1, 0.36, 0.04, 0.16, 'gold', 0xd4a640, [0.18, 0.04, 0.16]);
      for (const x of [-0.15, 0.15]) { P.b(L, x, 0.12, 0.14, 0.05, 0.16, 0.05, 'plaster', 0xf6f0e0, 1); P.b(L, x, 0.28, 0.14, 0.05, 0.07, 0.05, 'lamp', 0xffe0a0, 1); }
    },
    // 順路の 案内板(黒い 足・白い板・金の 矢印)
    mu_stand(K, P, o) {
      const S = K.body('guide-stand', { snd: 'metal' });
      P.b(S, 0, 0, 0, 0.4, 0.03, 0.3, 'metal', 0x2a2b2e, 1);
      P.b(S, 0, 0.03, 0, 0.04, 1.1, 0.04, 'metal', 0x2a2b2e, [0.04, 0.37, 0.04]);
      P.b(S, 0, 1.13, 0, 0.6, 0.42, 0.04, 'plastic', 0xf4f2ec, [0.3, 0.21, 0.04]);
      P.b(S, -0.08, 1.3, -0.025, 0.3, 0.05, 0.01, 'gold', 0xd4a640, 1);
      P.b(S, 0.1, 1.26, -0.025, 0.08, 0.13, 0.01, 'gold', 0xd4a640, 1);
      P.b(S, 0, 1.18, -0.025, 0.42, 0.02, 0.01, 'paper', 0x5a5a5a, 1);
    },
    // 募金の ガラスの箱(木の台の上)
    mu_donate(K, P, o) {
      const B = K.body('donate-stand', { snd: 'wood' });
      P.b(B, 0, 0, 0, 0.36, 0.9, 0.36, 'wood', 0x5a3a26, [0.18, 0.3, 0.18]);
      P.b(B, 0, 0.9, 0, 0.4, 0.03, 0.4, 'marble', 0xe8e2d6, 1);
      const G = K.body('donate-glass', { shatter: true, stick: true, snd: 'glass_small' });
      P.b(G, 0, 0.93, 0, 0.32, 0.36, 0.32, 'glass', 0xe8f4fa, [0.16, 0.18, 0.16]);
      const C = K.body('coins', { snd: 'gold_clang' });
      P.b(C, 0, 0.94, 0, 0.26, 0.08, 0.26, 'gold', 0xd4a640, [0.13, 0.08, 0.13]);
      P.b(C, -0.03, 1.02, 0.02, 0.1, 0.03, 0.06, 'paper', 0x9ac0a0, 1);
    },
    // かさ立て(銀の 筒+色の かさ 3本)
    mu_umbrella(K, P, o) {
      const B = K.body('umbrella-stand', { snd: 'metal' });
      P.b(B, 0, 0, 0, 0.34, 0.5, 0.34, 'chrome', 0xb8bcc0, [0.17, 0.25, 0.17]);
      [[0x24478a, -0.07, 0.04], [0xb8302a, 0.06, -0.05], [0x2a2b2e, 0.02, 0.08]].forEach(([c, x, z], i) => {
        const U = K.body('umbrella', { snd: 'soft' });
        P.b(U, x, 0.5, z, 0.07, 0.36 + i * 0.05, 0.07, 'fabric', c, 1);
        P.b(U, x, 0.86 + i * 0.05, z, 0.025, 0.12, 0.025, 'wood', 0x6a4a30, 1);
      });
    },
    // 金の大きな玉の彫刻(黒い大理石の台 → 細い首 → 玉)。首を 折ると 玉が 落ちる
    mu_gsphere(K, P, o) {
      const S = K.body('sphere-plinth'), R = o.r || 0.95;
      P.b(S, 0, 0, 0, 1.7, 0.55, 1.7, 'marble', 0x2c2c30, [0.57, 0.275, 0.57]);
      P.b(S, 0, 0.55, 0, 1.76, 0.05, 1.76, 'marble', 0x4a4a50, [0.44, 0.05, 0.44]);
      P.b(S, 0, 0.35, 0.86, 0.5, 0.08, 0.02, 'gold', 0xd4a640, 1);   // 名前の 金の札
      const N = K.body('sphere-neck', { snd: 'marble_crack' });
      P.b(N, 0, 0.6, 0, 0.36, 0.3, 0.36, 'marble', 0xe8e2d6, [0.18, 0.15, 0.18]);
      const G = K.body('sphere', { snd: 'gold_clang', landSnd: 'heavy_land' }), c = 0.9 + R, sl = 0.085;
      for (let y = 0.9; y < c + R - 0.03; y += sl) {
        const ym = y + sl / 2, r = Math.max(0.16, Math.sqrt(Math.max(0.02, R * R - (ym - c) * (ym - c)))), up = (ym - c) / R;
        // 奥行き 5本の帯(まん中・内・外)。外の帯ほど 明るい金(光を うけた ふち)・上のほうも 少し 明るく
        for (const [zc, bd, hw, col] of [[0, 0.4, 0.98, 0xe2b448], [0.4, 0.4, 0.9, 0xecc458], [-0.4, 0.4, 0.9, 0xecc458], [0.8, 0.4, 0.62, 0xf8dc80], [-0.8, 0.4, 0.62, 0xf8dc80]]) {
          const w = 2 * r * hw, cl = up > 0.55 ? 0xfae6a0 : col;
          P.b(G, 0, y, zc * r, w, sl, bd * r + 0.002, 'gold', cl, [w > 0.9 ? w / 2 : w, sl, bd * r + 0.002]);
        }
      }
    },
    // おみやげの棚(木の棚4段・陶器のカップ・小さい花びん・絵はがきの束)
    mu_shop(K, P, o) {
      const w = o.w || 2.0, d = 0.45, H = 1.9;
      const F = K.body('shop-shelf', { snd: 'wood' });
      P.b(F, 0, 0, -d / 2 + 0.02, w, H, 0.04, 'wood', 0x6a4a30, [w / 3, H / 4, 0.04]);
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.025), 0, 0, 0.05, H, d, 'wood', 0x7a5638, [0.05, H / 4, d]);
      const cols = [0xe8e2d6, 0x2a5a8a, 0xc8502a, 0x3a7a5a, 0xe8c050, 0x8a3a5a];
      [0.0, 0.5, 0.98, 1.44].forEach((y, r) => {
        P.b(F, 0, y, 0.01, w - 0.08, 0.04, d - 0.04, 'wood', 0x8a6444, [w / 3, 0.04, d]);
        const y0 = y + 0.04, n = Math.round(w / 0.3);
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + 0.08 + (i + 0.5) * (w - 0.16) / n, c = cols[(i + r * 2) % cols.length], k = (i + r) % 3;
          if (k === 2) { const Pc = K.body('postcards', { snd: 'paper' }); for (let j = 0; j < 3; j++) P.b(Pc, x, y0 + j * 0.05, 0, 0.18, 0.05, 0.13, 'paper', [0xf0e8d0, 0x9ac0e0, 0xe0a890][j], 1); continue; }
          const M = K.body('mug', { snd: 'ceramic_break' });
          if (k === 0) { P.b(M, x, y0, 0, 0.12, 0.14, 0.12, 'ceramic', c, 1); P.b(M, x + 0.07, y0 + 0.03, 0, 0.03, 0.08, 0.03, 'ceramic', c, 1); }
          else { P.b(M, x, y0, 0, 0.13, 0.2, 0.13, 'ceramic', c, 1); P.b(M, x, y0 + 0.2, 0, 0.07, 0.08, 0.07, 'ceramic', cols[(i + 3) % cols.length], 1); }
        }
      });
    },
    // 受付の カウンター(木の台・大理石の 天板・上に ガラスの ついたて・券を 出す機械・パンフレット立て)
    mu_ticket(K, P, o) {
      const w = o.w || 2.6;
      const C = K.body('ticket-desk', { snd: 'wood' });
      P.b(C, 0, 0, 0, w, 1.0, 0.7, 'wood', 0x5a3a26, [0.44, 0.5, 0.35]);
      for (let i = 0; i < 4; i++) P.b(C, -w / 2 + (i + 0.5) * w / 4, 0.12, 0.35, w / 4 - 0.06, 0.76, 0.02, 'wood', 0x6a4630, [w / 8, 0.38, 0.02]);
      P.b(C, 0, 1.0, 0, w + 0.06, 0.05, 0.76, 'marble', 0xe8e2d6, [0.33, 0.05, 0.38]);
      const G = K.body('ticket-glass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, 0, 1.05, 0.12, w - 0.1, 0.72, 0.02, 'glass', 0xe0f0f6, [0.2, 0.18, 0.02]);
      const R = K.body('ticket-rail', { snd: 'metal' });
      for (const x of [-w / 2 + 0.06, 0, w / 2 - 0.06]) P.b(R, x, 1.05, 0.12, 0.04, 0.76, 0.05, 'chrome', 0xc9ccd0, [0.04, 0.38, 0.05]);
      for (const x of [-w / 4, w / 4]) { const M = K.body('ticket-machine', { snd: 'plastic' }); P.b(M, x, 1.05, -0.15, 0.36, 0.26, 0.3, 'plastic', 0x2a2c30, [0.18, 0.13, 0.15]); P.b(M, x, 1.12, 0.0, 0.26, 0.14, 0.012, 'screen', 0x5ab0ff, 1); }
      const B = K.body('brochures', { snd: 'paper' });
      for (let i = 0; i < 4; i++) P.b(B, -w / 2 + 0.3 + i * 0.2, 1.05, 0.28, 0.16, 0.2, 0.08, 'paper', [0xe8c050, 0x9ac0e0, 0xe08a6a, 0xa8d0a0][i], 1);
    },
  },
  areas: [
    // ---- エリア1: 現代美術の部屋 ----
    { time: 30,   // 採点11回目: slow で 残り2.7秒だったので +3秒
      goal: { text: '展示室を こわせ', target: 'ガラスのケースと 吊りオブジェ' },
      room: { x0: -3.3, x1: 3.3, zf: 1.2, zb: -9.2, h: 5.2, wall: 0xf3f1ec, baseColor: 0xbdb7ac, skip: ['B'],
        floor: { mat: 'wood', colors: [0xc6a47a, 0xb89566], tile: 0.8 },
        pillarX: [-1.95, 1.95], pillarZ: [-2.2, -7.0], pillarMat: 'plaster', pillarColor: 0xf1eee8, pillarSize: 0.46,
        beamColor: 0xe4e1da, ceilColor: 0xf2f0ea, lamps: 'none' },
      items: [
        ['mu_sky', 0, -1.35, 0, { d: 1.26, free: true }], ['mu_sky', 0, -4.35, 0, { d: 1.26, free: true }], ['mu_sky', 0, -7.35, 0, { d: 1.26, free: true }],
        ['mu_rope', 0, -2.35, 0, { n: 3, sp: 1.15 }],
        ['mu_case', 0, -3.35, 0, { w: 1.7, d: 0.8, hb: 0.8, hg: 0.95, v: ['tall', 'jar', 'bottle'], c: 0, target: 0.35 }],
        ['mu_case', -1.55, -3.9, 0, { w: 0.62, d: 0.62, hb: 1.0, hg: 1.25, v: ['tall'], c: 3, cloth: 0x5a1e22 }],
        ['mu_case', 1.55, -3.9, 0, { w: 0.62, d: 0.62, hb: 1.0, hg: 1.25, v: ['bottle'], c: 2, cloth: 0x5a1e22 }],
        ['mu_frames', 0, -5.4, 0],
        // 採点10回目: 速い人で 3.5秒だったので 案内板・ベンチ・左右の旗を 数える物にした(塔は台が かたいので 数えない)
        ['mu_sign', 1.35, -4.75, 0],
        ['mu_bench', 0, -6.95, 0, { w: 1.9 }],
        ['mu_mobile', 0, -6.6, 0, { target: 0.3 }],
        ['mu_banner', -2.45, -4.6, 0, { c: [0x24478a, 0xe9e4d8] }], ['mu_banner', 2.45, -4.6, 0, { c: [0xb8302a, 0xe9e4d8] }],
        ['mu_tower', -1.85, -8.3, 0, { free: true }],
        ['mu_case', 1.75, -8.35, 0, { w: 1.1, v: ['bowl', 'jar', 'bottle'], c: 2 }],
        ['mu_ped', 1.75, -6.05, 0, { color: 0x2f5d6a, band: 0xd9c27a, h: 0.8 }],
        ['mu_frame', 0, -9.16, 0, { y: 1.4, w: 2.6, h: 1.8, k: 0 }],
        ['mu_frame', -3.26, -8.2, 1, { y: 1.5, w: 1.2, h: 1.4, k: 2, gold: true, free: true }],
        ['mu_frame', 3.26, -8.2, 3, { y: 1.5, w: 1.2, h: 1.4, k: 1, gold: true, free: true }],
      ] },
    // ---- エリア2: 古代の部屋(奥の壁が はじける) ----
    { time: 21, camera: { pos: [0, 1.62, -7.6], look: [0, 1.25, -19] }, moveTime: 2.0,
      spot: { pos: [0, 4.0, -9.8], target: [0, 0.8, -15.5], power: 70, angle: 0.9 },
      hint: '古代の部屋だ! 石の門と つぼを こわせ',
      goal: { text: '古代の部屋を こわせ', target: 'つぼのケースと 石の門' },
      wall: { x: 0, z: -9.35, w: 6.6, h: 5.45, color: 0xf3f1ec },
      room: { x0: -3.3, x1: 3.3, zf: -9.2, zb: -19, h: 4.4, wall: 0xcdb894, wallMat: 'stone', baseColor: 0x6a5a44, skip: ['R', 'L'],
        floor: { mat: 'stone', colors: [0xb8a688, 0xa8967a], tile: 0.9 },
        pillarX: [-2.85, 2.85], pillarZ: [-10.0, -18.4], pillarMat: 'stone', pillarColor: 0xc8b08a, pillarSize: 0.5,
        beamColor: 0x8a7458, ceilColor: 0x6a5a48, ceilMat: 'wood', lamps: 'none' },
      items: [
        ['mu_case', 0, -11.2, 0, { w: 1.6, d: 0.75, hb: 0.8, hg: 0.85, v: ['amph', 'jar', 'bowl'], cols: [0xb0603a, 0x6a4a2a, 0xc8a070], bands: [0x1a1410, 0xe0c890, 0x2a3a4a], cloth: 0x3a2a1e, target: 0.35 }],
        ['mu_ped', -1.5, -12.1, 0, { v: 'amph', color: 0xb0603a, band: 0x1a1410, h: 0.9 }],
        ['mu_stele', 1.8, -12.6, 0],
        ['mu_ped', 0.75, -13.5, 0, { v: 'jar', color: 0x6a4a2a, band: 0xe0c890, h: 0.6 }],
        ['mu_kame', -1.25, -14.2, 0],
        ['mu_obelisk', 1.35, -14.9, 0],
        ['mu_colfrag', -1.7, -16.0, 0],
        ['mu_ped', 2.2, -17.7, 0, { v: 'bottle', color: 0x2a3a4a, band: 0xe0c890, h: 0.75 }],
        ['mu_ped', -2.2, -10.4, 0, { v: 'bowl', color: 0xc8a070, band: 0x1a1410, h: 0.7 }],
        ['mu_gate', 0, -16.9, 0, { target: 0.2 }],
        ['mu_relief', 0, -18.96, 0, { free: true }],
        ['mu_case', -2.7, -18.0, 1, { w: 1.2, d: 0.6, v: ['bowl', 'amph'], cols: [0x6a4a2a, 0xb0603a], bands: [0xe0c890], cloth: 0x3a2a1e }],
      ] },
    // ---- エリア3: 恐竜の部屋(右の壁が はじけて、上を見上げる) ----
    { time: 22, camera: { pos: [2.0, 1.55, -13.6], look: [14, 5.0, -13.6] }, moveTime: 2.2,
      spot: { pos: [5.0, 7.6, -13.6], target: [11.0, 2.5, -13.6], power: 90, angle: 1.0 },
      hint: '恐竜の骨だ! 骨を ぜんぶ 落とせ',
      goal: { text: '恐竜の部屋を こわせ', target: '恐竜の骨' },
      wall: { x: 3.45, z: -14.1, rot: 1, w: 9.8, h: 4.65, color: 0xcdb894, mat: 'stone' },
      room: { x0: 3.3, x1: 15.5, zf: -9.2, zb: -19, h: 8.5, wall: 0xe8e6e0, baseColor: 0x5a5a5a, skip: ['L'], front: true,
        windowsR: [[-17.6, -10.6]], winY: [5.4, 8.0], glass: 0xcfe4f2,
        floor: { mat: 'stone', colors: [0x8a8680, 0x7a7670], tile: 1.0 },
        pillarX: [4.0, 14.8], pillarZ: [-9.8, -18.4], pillarMat: 'concrete', pillarColor: 0xdcdad4, pillarSize: 0.5,
        beamColor: 0xd0cec8, ceilColor: 0xe4e2dc, lamps: 'none' },
      items: [
        ['mu_sky', 7.6, -12.5, 0, { h: 8.5, d: 1.26, w: 3.0, free: true }], ['mu_sky', 7.6, -15.5, 0, { h: 8.5, d: 1.26, w: 3.0, free: true }],
        ['mu_sky', 11.6, -12.5, 0, { h: 8.5, d: 1.26, w: 3.0, free: true }], ['mu_sky', 11.6, -15.5, 0, { h: 8.5, d: 1.26, w: 3.0, free: true }],
        ['mu_balcony', 14.8, -14.0, 0, { d: 7.0, hy: 4.0 }],
        ['mu_dino', 11.0, -13.45, 0, { top: 8.4, target: 0.2 }],
        ['mu_ptero', 12.2, -14.0, 3, { hy: 6.5, top: 8.4, free: true }],
        ['mu_skull', 7.2, -11.6, 3], ['mu_skull', 7.2, -16.4, 3],   // 採点10回目: 台を数えなくした分 速すぎるので 頭の骨を1つ足し ロープも数える
        ['mu_rope', 8.9, -13.6, 1, { n: 4, sp: 1.3 }],
        ['mu_banner', 13.2, -11.3, 1, { top: 8.5, h: 3.2, w: 1.2, c: [0x2a5a3a, 0xe9e4d8], free: true }],
        ['mu_banner', 13.2, -16.7, 1, { top: 8.5, h: 3.2, w: 1.2, c: [0xb8702a, 0xe9e4d8], free: true }],
      ] },
    // ---- エリア4: ガラス工芸の部屋(古代の部屋の 左の壁が はじける) ----
    { time: 16, camera: { pos: [-2.5, 1.62, -14.1], look: [-12.3, 1.55, -14.45] }, moveTime: 2.0,   // 採点11回目: 見る点を 少し奥へ。ふり返りが 奥(展示の多い側)回りになり、手前の 壁で 画面が ふさがらない
      spot: { pos: [-6.0, 4.3, -14.1], target: [-9.4, 0.5, -14.1], power: 145, angle: 1.05 },
      hint: 'ガラス工芸の部屋だ! 色ガラスを ぜんぶ 割れ',
      goal: { text: 'ガラスの部屋を こわせ', target: 'ガラスの シャンデリアと 塔' },
      wall: { x: -3.45, z: -14.1, rot: 1, w: 9.8, h: 4.65, color: 0xcdb894, mat: 'stone' },
      room: { x0: -12.3, x1: -3.3, zf: -9.2, zb: -19, h: 4.6, wall: 0x46526e, baseColor: 0x15181e, skip: ['R'],
        floor: { mat: 'wood', colors: [0x5a4030, 0x4e382a], tile: 1.2 },
        pillarX: [-11.6], pillarZ: [-10.0, -18.2], pillarMat: 'plaster', pillarColor: 0x56607a, pillarSize: 0.46,
        beamColor: 0x46506a, ceilColor: 0x3a4256, lamps: 'none' },
      items: [
        ['mu_gshelf', -12.05, -11.5, 1, { w: 2.3 }], ['mu_gshelf', -12.05, -14.1, 1, { w: 2.3 }], ['mu_gshelf', -12.05, -16.7, 1, { w: 2.3 }],
        ['mu_gart', -8.4, -14.0, 0, { top: 4.5, target: 0.35 }],
        ['mu_gtower', -9.3, -16.0, 0, { target: 0.4 }],
        ['mu_case', -9.4, -12.2, 1, { w: 1.2, d: 0.7, hb: 0.85, hg: 0.7, v: ['bowl', 'tall', 'bottle'], mat: 'bottle', cols: [0x2a8ad8, 0xe0482a, 0x30b880], bands: [0xf0d040, 0xf0a030, 0x9a3ad0], cloth: 0x15181e }],
        ['mu_gbowl', -7.3, -12.6, 0, { color: 0xf0a030, band: 0xe0482a }], ['mu_gbowl', -7.3, -15.6, 0, { v: 'jar', s: 1.4, color: 0x30c0a0, band: 0xf0d040 }],
        ['mu_glow', -6.6, -14.1, 1, { w: 1.6 }],
        ['mu_gplate', -12.26, -10.75, 1, { y: 3.5, color: 0x2a8ad8, band: 0xf0d040 }], ['mu_gplate', -12.26, -12.8, 1, { y: 3.5, r: 0.36, color: 0xe0482a, band: 0x30b880 }],
        ['mu_gplate', -12.26, -15.4, 1, { y: 3.5, r: 0.36, color: 0x30b880, band: 0xf0a030 }], ['mu_gplate', -12.26, -17.45, 1, { y: 3.5, color: 0x9a3ad0, band: 0xf0d040 }],
        ['mu_gpend', -6.4, -12.6, 0, { top: 4.6, len: 1.0, color: 0x2a8ad8 }], ['mu_gpend', -6.4, -15.6, 0, { top: 4.6, len: 1.0, color: 0x30b880 }],
        ['mu_gpend', -10.6, -14.1, 0, { top: 4.6, len: 0.9, color: 0xf0a030 }],
      ] },
    // ---- エリア5: 入口の大ホール(ふり返ると 手前の壁が はじける・さいご) ----
    { time: 25, camera: { pos: [-7.8, 1.65, -10.0], look: [-7.8, 2.3, 1.2] }, moveTime: 2.2,
      spot: { pos: [-7.8, 4.9, -8.2], target: [-7.8, 0.8, -1.0], power: 90, angle: 1.0 },
      hint: '大ホールだ! 大シャンデリアと 金の玉を 落とせ',
      goal: { text: '大ホールを こわせ', target: '大シャンデリアと 金の玉' },
      wall: { x: -7.8, z: -9.35, w: 9.0, h: 4.85, color: 0x232a3a },
      room: { x0: -12.3, x1: -3.3, zf: 0.3, zb: -9.2, h: 5.2, wall: 0xf3f1ec, baseColor: 0xbdb7ac, skip: ['R', 'B'], front: true,
        windowsF: [[-9.4, -6.2]], winY: [0.25, 3.6], glass: 0xcfe4f2,
        floor: { mat: 'marble', colors: [0xe8e4dc, 0xd4cfc4], tile: 1.2 },
        pillarX: [-11.6, -4.2], pillarZ: [-0.4], pillarMat: 'marble', pillarColor: 0xe8e2d6, pillarSize: 0.5,
        beamColor: 0xe4e1da, ceilColor: 0xf2f0ea, lamps: 'none' },
      items: [
        ['mu_gart', -7.8, -4.5, 0, { top: 5.1, big: true, chain: 0.7, rings: [0.6, 1.1, 1.45, 1.2, 0.7], target: 0.3 }],
        ['mu_gsphere', -7.8, -1.6, 0, { target: 0.3 }],
        ['mu_ticket', -10.2, -5.0, 2, { w: 2.4 }],
        ['mu_shop', -5.5, -5.0, 2, { w: 1.8 }],
        ['mu_case', -7.8, -6.9, 2, { w: 1.3, d: 0.6, hb: 0.75, hg: 0.42, v: ['bowl', 'bottle', 'bowl'], cols: [0xe8e2d6, 0x2a5a8a, 0xc8502a], cloth: 0x2a2f3a }],
        ['mu_ped', -5.6, -0.9, 0, { v: 'tall', color: 0x2a5a8a, band: 0xe0c070, h: 0.8 }], ['mu_ped', -10.0, -0.9, 0, { v: 'amph', color: 0xb0603a, band: 0x1a1410, h: 0.8 }],
        ['mu_rope', -7.8, -3.0, 0, { n: 3, sp: 1.1, free: true }],
        ['mu_frame', -10.4, 0.26, 2, { y: 1.25, w: 1.3, h: 1.7, k: 3, gold: true }], ['mu_frame', -5.25, 0.26, 2, { y: 1.25, w: 1.3, h: 1.7, k: 2, gold: true }],
        ['mu_bench', -10.4, -0.85, 0, { w: 1.4 }], ['mu_bench', -5.25, -0.85, 0, { w: 1.4 }],
        ['mu_sconce', -9.75, 0.28, 2, { y: 2.4 }], ['mu_sconce', -5.85, 0.28, 2, { y: 2.4 }],
        ['mu_stand', -9.6, -3.3, 2],
        ['mu_donate', -5.7, -3.1, 0],
        ['mu_umbrella', -11.6, -2.2, 0],
      ] },
  ],
};
