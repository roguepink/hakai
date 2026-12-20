// 2面「夜のバー」(v2)。奥の壁いっぱいに 酒びんの棚と鏡、手前に長いカウンター。
//   レンガの柱が4本(手前の2本はカウンターの間を通る)。柱を壊すと天井と下がり天井が落ちる。暗めで あたたかい光。書き方は docs/stage-guide-v2.md
//   物の名前はほかの面とぶつからないように 頭に bar_ をつける(props は全部の面で共通の箱に入るため)
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[(rnd() * a.length) | 0];
// びんの色(色つきガラス)。茶・緑・こはく・すき通り・青・赤
const GLASS = [0x5a2c12, 0x2f5a2a, 0xb8741e, 0xd8e8e0, 0x7a3a10, 0x1f4a3a, 0x9c5a1a, 0x2a4a7a, 0x8a1e22, 0xc9a24a, 0x3a6a30, 0xe6eef0];
const CAP = [0xd4a640, 0x1a1a1a, 0x8a1e22, 0xc8cbce, 0x1a1a1a];

// びん1本(胴・肩・首・ふた)。x,z は物の中の座標、y は下の高さ
function bottle(K, P, x, y, z, s) {
  const B = K.body('bar_bottle'), c = pick(GLASS), h = (0.2 + rnd() * 0.12) * (s || 1), w = 0.065 + rnd() * 0.025;
  P.b(B, x, y, z, w, h, w, 'bottle', c, 1);
  P.b(B, x, y + h, z, 0.026, 0.09 + rnd() * 0.05, 0.026, 'bottle', c, 1);
  if (rnd() < 0.55) P.b(B, x, y + 0.05 + h * 0.25, z + w / 2, w * 0.8, h * 0.4, 0.004, 'paper', pick([0xf0e8d0, 0x1a1a1a, 0xe8d8a8, 0x8a1e22, 0xf6f6f0]), 1);
  return w;
}
// ワイングラス(台・脚・器)。当たると割れる
function wineGlass(K, P, x, y, z) {
  const G = K.body('bar_glass', { shatter: true });
  P.b(G, x, y, z, 0.07, 0.008, 0.07, 'glass', 0xe8f4f8, 1);
  P.b(G, x, y + 0.008, z, 0.012, 0.09, 0.012, 'glass', 0xe8f4f8, 1);
  P.b(G, x, y + 0.098, z, 0.075, 0.09, 0.075, 'glass', 0xe8f4f8, 1);
}
// ロックグラス(太く低い)
function rockGlass(K, P, x, y, z, amber) {
  const G = K.body('bar_glass', { shatter: true });
  P.b(G, x, y, z, 0.08, 0.09, 0.08, 'glass', 0xeaf6fa, 1);
  if (amber) P.b(G, x, y + 0.01, z, 0.06, 0.04, 0.06, 'bottle', 0xc07a20, 1);
}

export default {
  id: 'v2-bar', no: 2,
  title: '夜のバー', sub: '棚いっぱいの びんも 鏡も',
  color: '#5a2a3a', time: 60, hp: 1.06, backdrop: 'night',
  camera: { pos: [0, 1.62, -0.4], look: [0, 1.62, -7], fov: 60 },
  light: { sky: '#ffcf9a', ground: '#2a1610', skyPower: 0.42, sunPower: 0.0, bg: '#050304',
    points: [{ pos: [0, 2.5, -4.6], color: '#ffad5a', power: 8, distance: 9 }, { pos: [0, 2.1, -6.6], color: '#ffa050', power: 10, distance: 6 }] },
  spot: { pos: [0, 3.2, -2.0], target: [0, 0.9, -6.4], power: 55, angle: 1.05 },
  blast: 0.43,
  bgm: { tempo: 92, key: 'F', mood: 'groove' },
  room: { x0: -3.2, x1: 3.2, zf: 0.25, zb: -8.2, h: 3.4, wall: 0x4a2226, wallMat: 'plaster', baseColor: 0x1a100c,
    floor: { mat: 'wood', colors: [0x3e2a1c, 0x4a3222, 0x35241a], tile: 0.6 },
    pillarX: [-1.15, 1.15], pillarZ: [-5.4, -7.75], pillarMat: 'stone', pillarColor: 0x5a2c22, pillarSize: 0.4,
    beamColor: 0x2e2018, ceilColor: 0x2a201a, ceilMat: 'wood', lamps: 'none' },
  props: {
    // 奥の壁の下の戸棚(はば w)。上に棚 bar_shelves を乗せる
    bar_backCab(K, P, o) {
      const C = K.body('bar_backcab'), w = o.w;
      P.b(C, 0, 0, 0, w, 0.1, 0.56, 'wood', 0x1e130c, [0.4, 0.1, 0.28]);
      P.b(C, 0, 0.1, 0, w, 0.82, 0.56, 'wood', 0x4a2818, [0.18, 0.205, 0.28]);
      const n = Math.max(1, Math.round(w / 0.55));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * w / n;
        P.b(C, x, 0.16, 0.285, w / n - 0.06, 0.7, 0.012, 'wood', 0x5c3420, [0.25, 0.35, 0.012]);
        P.b(C, x + (i % 2 ? -1 : 1) * (w / n / 2 - 0.08), 0.48, 0.295, 0.02, 0.14, 0.02, 'gold', 0xd4a640, 1);
      }
      P.b(C, 0, 0.92, 0.02, w, 0.05, 0.6, 'marble', 0x2a2628, [0.3, 0.05, 0.3]);
      // 戸棚の上の グラスと びん
      if (!o.bare) for (let x = -w / 2 + 0.12; x < w / 2 - 0.1; x += 0.16 + rnd() * 0.08) {
        if (rnd() < 0.5) rockGlass(K, P, x, 0.97, 0.12, false); else bottle(K, P, x, 0.97, 0.05, 1.05);
      }
    },
    // 酒びんの棚(はば w・高さ h・段 n)。木のわく+ガラスの棚板。mirror なら奥が鏡
    bar_shelves(K, P, o) {
      const w = o.w, h = o.h, n = o.n, F = K.body('bar_shelfframe'), y0 = o.y0 || 0;
      P.b(F, -w / 2 + 0.03, y0, 0, 0.06, h, 0.3, 'wood', 0x3a2014, [0.06, h / 6, 0.3]);
      P.b(F, w / 2 - 0.03, y0, 0, 0.06, h, 0.3, 'wood', 0x3a2014, [0.06, h / 6, 0.3]);
      P.b(F, 0, y0 + h - 0.08, 0, w - 0.12, 0.08, 0.3, 'wood', 0x3a2014, [0.4, 0.08, 0.3]);
      if (o.mirror) { const M = K.body('bar_mirror', { shatter: true, stick: true }); P.b(M, 0, y0, -0.135, w - 0.12, h - 0.08, 0.02, 'glass', 0xa8bcc8, 9); }
      else P.b(F, 0, y0, -0.14, w - 0.12, h - 0.08, 0.02, 'wood', 0x24140c, [0.4, h / 6, 0.02]);
      const gap = (h - 0.12) / n;
      for (let r = 0; r < n; r++) {
        const y = y0 + 0.04 + r * gap;
        // 鏡の区画はガラスの棚板(当たると割れて びんが落ちる)。左右は木の棚板(当たった所だけ欠ける)
        if (o.mirror) { const G = K.body('bar_shelfglass', { shatter: true, stick: true }); P.b(G, 0, y, 0.01, w - 0.12, 0.02, 0.26, 'glass', 0xcfe6ec, 9); }
        else P.b(F, 0, y - 0.01, 0.01, w - 0.12, 0.03, 0.27, 'wood', 0x4a2a18, [0.2, 0.03, 0.27]);
        const L = K.body('bar_shelfled', { stick: true });
        P.b(L, 0, y - 0.015, 0.125, w - 0.12, 0.015, 0.015, 'led', 0xffc878, [0.4, 0.015, 0.015]);
        let x = -w / 2 + 0.1;
        const big = r === 0 ? 1.15 : 1;
        while (x < w / 2 - 0.1) {
          if (rnd() < 0.06) { x += 0.08; continue; }
          const bw = bottle(K, P, x, y + 0.02, 0.0, Math.min(big, (gap - 0.1) / 0.36));
          x += bw + 0.012 + rnd() * 0.02;
        }
      }
    },
    // 長いカウンター(はば w)。木の前板・大理石の天板・真ちゅうの足かけ
    bar_counter(K, P, o) {
      const w = o.w, C = K.body('bar_counter');
      P.b(C, 0, 0, -0.1, w, 0.12, 0.82, 'wood', 0x1a0e08, [0.35, 0.12, 0.27]);
      P.b(C, 0, 0.12, -0.1, w, 0.86, 0.8, 'wood', 0x5a2e1c, [0.15, 0.172, 0.2]);
      const n = Math.round(w / 0.6);
      for (let i = 0; i <= n; i++) P.b(C, -w / 2 + i * w / n, 0.14, 0.31, 0.07, 0.8, 0.03, 'wood', 0x6e3c24, [0.07, 0.27, 0.03]);
      for (let i = 0; i < n; i++) P.b(C, -w / 2 + (i + 0.5) * w / n, 0.4, 0.305, w / n - 0.18, 0.32, 0.012, 'wood', 0x4a2414, [0.2, 0.16, 0.012]);
      P.b(C, 0, 0.98, -0.05, w, 0.04, 0.92, 'wood', 0x2a160c, [0.35, 0.04, 0.31]);
      const T = K.body('bar_top');
      P.b(T, 0, 1.02, 0.06, w, 0.05, 0.74, 'marble', 0xd9d0c4, [0.2, 0.05, 0.25]);
      // 足かけ(真ちゅうの棒と金具)
      const R = K.body('bar_rail', { stick: true });
      P.b(R, 0, 0.2, 0.46, w - 0.2, 0.045, 0.045, 'gold', 0xd4a640, [0.35, 0.045, 0.045]);
      for (let i = 0; i <= n; i += 2) P.b(R, -w / 2 + 0.1 + i * (w - 0.2) / n, 0.18, 0.375, 0.03, 0.08, 0.13, 'gold', 0xc49636, 1);
      // ビールの注ぎ口(ぴかぴかの金属)
      const tp = o.tap || 0;
      const TP = K.body('bar_tap');
      P.b(TP, tp, 1.07, -0.1, 0.36, 0.05, 0.12, 'chrome', 0xd8dadc, 1);
      P.b(TP, tp, 1.12, -0.1, 0.07, 0.42, 0.07, 'chrome', 0xd8dadc, [0.07, 0.21, 0.07]);
      P.b(TP, tp, 1.44, -0.1, 0.5, 0.08, 0.1, 'chrome', 0xd8dadc, [0.25, 0.08, 0.1]);
      for (const dx of [-0.17, 0, 0.17]) { P.b(TP, tp + dx, 1.32, -0.07, 0.03, 0.12, 0.03, 'chrome', 0xc8cacc, 1); P.b(TP, tp + dx, 1.52, -0.08, 0.035, 0.14, 0.035, 'wood', pick([0x1a1a1a, 0x8a1e22, 0x2a160c]), 1); }
      // 天板の上: グラス・びん・灰色のトレー
      for (let x = -w / 2 + 0.25; x < w / 2 - 0.2; x += 0.26 + rnd() * 0.3) {
        if (Math.abs(x - tp) < 0.35) continue;
        const k = rnd();
        if (k < 0.45) wineGlass(K, P, x, 1.07, 0.15 + rnd() * 0.12);
        else if (k < 0.75) rockGlass(K, P, x, 1.07, 0.12 + rnd() * 0.15, rnd() < 0.6);
        else bottle(K, P, x, 1.07, -0.05, 1.05);
      }
    },
    // 天井の板張り(小梁と小梁の間を うめる)。js = 小梁の z の列
    bar_ceil(K, P, o) {
      const js = o.js, y0 = 3.3, y1 = 3.4;
      for (let i = 0; i < js.length - 1; i++) {
        const C = K.body('bar_ceil', { stick: true });
        const z0 = js[i + 1] + 0.12, z1 = js[i] - 0.12;
        for (let x = -3.2, k = 0; x < 3.19; x += 0.4, k++) K.box(C, x, y0 + (k % 2 ? 0.02 : 0), z0, Math.min(3.2, x + 0.4), y1, z1, 'wood', k % 2 ? 0x4a2c1a : 0x3a2214, [0.4, 0.1, 0.42]);
      }
    },
    // カウンターの上の 下がり天井(木の箱・下に小さな照明)。大梁をよけて3つに分ける
    bar_soffit(K, P, o) {
      const z0 = o.z0, z1 = o.z1, y0 = 3.0, y1 = 3.3;
      for (const [a, b] of [[-3.2, -1.35], [-0.95, 0.95], [1.35, 3.2]]) {
        const S = K.body('bar_soffit', { stick: true });
        K.box(S, a, y0, z0, b, y1, z1, 'wood', 0x3a2216, [0.2, 0.15, 0.2]);
        K.box(S, a, y0 - 0.04, z1 - 0.06, b, y0 + 0.3, z1, 'wood', 0x5a3420, [0.2, 0.17, 0.06]);
        K.box(S, a, y0 + 0.12, z1, b, y0 + 0.15, z1 + 0.015, 'gold', 0xc49636, [0.4, 0.03, 0.015]);
        for (let x = a + 0.4; x < b - 0.2; x += 0.8) for (const z of [z0 + 0.4, z1 - 0.45]) {
          const L = K.body('bar_downlight', { stick: true, lamp: true });
          K.box(L, x - 0.07, y0 - 0.02, z - 0.07, x + 0.07, y0, z + 0.07, 'lamp', 0xffd090, 1);
        }
      }
    },
    // 背の高いいす
    bar_stool(K, P, o) {
      const S = K.body('bar_stool');
      P.b(S, 0, 0, 0, 0.4, 0.03, 0.4, 'metal', 0x1c1c1e, [0.2, 0.03, 0.2]);
      P.b(S, 0, 0.03, 0, 0.05, 0.72, 0.05, 'chrome', 0xc8cacc, [0.05, 0.24, 0.05]);
      P.b(S, 0, 0.3, 0, 0.34, 0.025, 0.025, 'chrome', 0xc8cacc, 1);
      P.b(S, 0, 0.3, 0, 0.025, 0.025, 0.34, 'chrome', 0xc8cacc, 1);
      P.b(S, 0, 0.75, 0, 0.4, 0.04, 0.4, 'metal', 0x1c1c1e, [0.2, 0.04, 0.2]);
      P.b(S, 0, 0.79, 0, 0.42, 0.08, 0.42, 'fabric', o.color || 0x7a1e22, [0.21, 0.08, 0.21]);
      if (o.back) P.b(S, 0, 0.87, -0.19, 0.38, 0.3, 0.05, 'fabric', o.color || 0x7a1e22, [0.19, 0.15, 0.05]);
    },
    // つり下げのランプ(天井の小梁からつるす・壊すと暗くなる)。top = 小梁の下の高さ
    bar_pendant(K, P, o) {
      const L = K.body('bar_pendant', { stick: true, lamp: true, landSnd: 'glass_small' }), top = o.top, len = o.len || 1.0;
      P.b(L, 0, top - 0.04, 0, 0.12, 0.04, 0.12, 'metal', 0x1a1a1a, 1);
      P.b(L, 0, top - len, 0, 0.012, len - 0.04, 0.012, 'metal', 0x111111, [0.012, 0.5, 0.012]);
      P.b(L, 0, top - len - 0.12, 0, 0.12, 0.12, 0.12, 'gold', 0xb8862e, 1);
      P.b(L, 0, top - len - 0.26, 0, 0.32, 0.14, 0.32, 'gold', 0xb8862e, [0.16, 0.14, 0.16]);
      P.b(L, 0, top - len - 0.3, 0, 0.16, 0.06, 0.16, 'lamp', 0xffc070, 1);
    },
    // ネオン(抽象的な形: 輪と波)。壁にくっつく
    bar_neon(K, P, o) {
      const N = K.body('bar_neon', { stick: true, snd: 'neon' }), c1 = o.c1 || 0xff3a8a, c2 = o.c2 || 0x3ad8ff, t = 0.035;
      P.b(N, 0, 0, 0, o.w || 1.8, o.h || 0.62, 0.02, 'metal', 0x0c0c10, [0.3, 0.31, 0.02]);
      const r = 0.22, cx = -0.48, cy = 0.31;
      // 輪(四角を丸っぽく 8本で)
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.b(N, cx + Math.cos(a) * r, cy + Math.sin(a) * r - t / 2, 0.025, 0.12, t, t, 'neon', c1, 1); }
      // 波(右へ)
      for (let i = 0; i < 9; i++) { const x = -0.12 + i * 0.11, y = 0.31 + Math.sin(i * 0.9) * 0.12; P.b(N, x, y, 0.025, 0.1, t, t, 'neon', c2, 1); }
      P.b(N, 0.32, 0.08, 0.025, 0.95, t, t, 'neon', c1, [0.32, t, t]);
    },
    // ビールのたる(立てて置く)。上に重ねるときは {y}
    bar_barrel(K, P) {
      const B = K.body('bar_barrel', { snd: 'barrel' }), wd = 0x7a4a26, h = 0.82;
      P.b(B, 0, 0, 0, 0.52, h, 0.52, 'wood', wd, [0.26, h / 3, 0.26]);
      P.b(B, 0, 0.04, 0, 0.62, h - 0.08, 0.34, 'wood', 0x86542c, [0.31, (h - 0.08) / 3, 0.34]);
      P.b(B, 0, 0.04, 0, 0.34, h - 0.08, 0.62, 'wood', 0x86542c, [0.34, (h - 0.08) / 3, 0.31]);
      for (const y of [0.1, h / 2 - 0.03, h - 0.16]) { P.b(B, 0, y, 0, 0.64, 0.05, 0.36, 'metal', 0x2a2a2c, [0.32, 0.05, 0.36]); P.b(B, 0, y, 0, 0.36, 0.05, 0.64, 'metal', 0x2a2a2c, [0.36, 0.05, 0.32]); }
      P.b(B, 0.12, h - 0.01, 0, 0.06, 0.01, 0.06, 'chrome', 0xc8cacc, 1);
    },
    // 背の高い丸テーブル(グラスつき)
    bar_hightable(K, P) {
      const T = K.body('bar_hightable');
      P.b(T, 0, 0, 0, 0.5, 0.04, 0.5, 'metal', 0x1a1a1c, [0.25, 0.04, 0.25]);
      P.b(T, 0, 0.04, 0, 0.07, 1.0, 0.07, 'chrome', 0xbfc2c4, [0.07, 0.33, 0.07]);
      P.b(T, 0, 1.04, 0, 0.66, 0.04, 0.66, 'wood', 0x6a3a20, [0.33, 0.04, 0.33]);
      P.b(T, 0, 1.04, 0, 0.5, 0.04, 0.76, 'wood', 0x6a3a20, [0.25, 0.04, 0.38]);
      P.b(T, 0, 1.04, 0, 0.76, 0.04, 0.5, 'wood', 0x6a3a20, [0.38, 0.04, 0.25]);
      wineGlass(K, P, -0.15, 1.08, 0.1); rockGlass(K, P, 0.18, 1.08, -0.05, true); bottle(K, P, 0.0, 1.08, -0.2, 1.1);
      const C = K.body('bar_candle', { lamp: true }); P.b(C, 0.12, 1.08, 0.2, 0.06, 0.07, 0.06, 'lamp', 0xffb060, 1);
    },
    // 寝かせた びんの棚(壁につける)。横 w・高さ h
    bar_wineRack(K, P, o) {
      const w = o.w, h = o.h, R = K.body('bar_winerack', { stick: true });
      const nx = Math.round(w / 0.13), ny = Math.round(h / 0.13);
      P.b(R, 0, 0, -0.16, w, h, 0.02, 'wood', 0x2a160c, [0.4, h / 4, 0.02]);
      for (let i = 0; i <= nx; i++) P.b(R, -w / 2 + i * w / nx, 0, 0, 0.02, h, 0.32, 'wood', 0x5a341c, [0.02, h / 4, 0.32]);
      for (let j = 0; j <= ny; j += 1) P.b(R, 0, j * h / ny - (j === ny ? 0.02 : 0), 0, w, 0.02, 0.32, 'wood', 0x5a341c, [w / 3, 0.02, 0.32]);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        if (rnd() < 0.12) continue;
        const B = K.body('bar_bottle'), c = pick([0x1f3a1e, 0x2a1a10, 0x3a1410, 0x22301e]);
        P.b(B, -w / 2 + (i + 0.5) * w / nx, j * h / ny + 0.02, 0.02, 0.085, 0.085, 0.24, 'bottle', c, 1);
        P.b(B, -w / 2 + (i + 0.5) * w / nx, j * h / ny + 0.045, 0.16, 0.03, 0.03, 0.06, 'gold', pick(CAP), 1);
      }
    },
    // ガラス戸のワインの冷蔵庫
    bar_cooler(K, P) {
      const C = K.body('bar_cooler');
      P.b(C, 0, 0, 0, 0.7, 1.9, 0.6, 'metal', 0x1c1c1e, [0.35, 0.32, 0.3]);
      P.b(C, 0, 0.12, 0.29, 0.6, 1.68, 0.01, 'metal', 0x0a0a0c, [0.3, 0.42, 0.01]);
      for (let r = 0; r < 6; r++) {
        P.b(C, 0, 0.2 + r * 0.27, 0.12, 0.6, 0.02, 0.32, 'metal', 0x6a6c70, [0.3, 0.02, 0.32]);
        for (let i = 0; i < 5; i++) { const B = K.body('bar_bottle'); P.b(B, -0.24 + i * 0.12, 0.22 + r * 0.27, 0.05, 0.08, 0.08, 0.3, 'bottle', pick([0x2f5a2a, 0x7a1e22, 0xd8e8e0, 0x3a1410]), 1); }
      }
      P.b(C, 0, 1.84, 0.29, 0.6, 0.03, 0.02, 'led', 0x8ad0ff, [0.3, 0.03, 0.02]);
      const G = K.body('bar_coolerglass', { shatter: true, stick: true }); P.b(G, 0, 0.12, 0.31, 0.6, 1.68, 0.02, 'glass', 0xbfe0f0, 9);
      P.b(G, 0.26, 0.7, 0.335, 0.03, 0.5, 0.03, 'chrome', 0xd8dadc, [0.03, 0.25, 0.03]);
    },
    // ソファ席(革のソファ+低いテーブル)
    bar_booth(K, P, o) {
      const S = K.body('bar_sofa'), c = o.color || 0x5a1a1c, w = o.w || 1.6;
      P.b(S, 0, 0, 0, w, 0.1, 0.7, 'wood', 0x1a0e08, [0.4, 0.1, 0.35]);
      P.b(S, 0, 0.1, 0, w, 0.32, 0.7, 'fabric', c, [0.27, 0.16, 0.23]);
      P.b(S, 0, 0.42, -0.27, w, 0.62, 0.16, 'fabric', c, [0.2, 0.2, 0.16]);
      for (let i = 0; i < 4; i++) P.b(S, -w / 2 + (i + 0.5) * w / 4, 0.55, -0.18, w / 4 - 0.04, 0.42, 0.04, 'fabric', 0x6a2224, [0.2, 0.21, 0.04]);
      for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) P.b(S, x, 0.42, 0.02, 0.16, 0.22, 0.6, 'fabric', c, [0.16, 0.22, 0.3]);
      const T = K.body('bar_lowtable');
      P.b(T, 0, 0, 0.8, 0.08, 0.5, 0.08, 'gold', 0xb8862e, [0.08, 0.25, 0.08]);
      P.b(T, 0, 0, 0.8, 0.42, 0.03, 0.42, 'metal', 0x1a1a1c, [0.21, 0.03, 0.21]);
      P.b(T, 0, 0.5, 0.8, 0.7, 0.04, 0.7, 'marble', 0xd9d0c4, [0.35, 0.04, 0.35]);
      rockGlass(K, P, -0.15, 0.54, 0.75, true); rockGlass(K, P, 0.12, 0.54, 0.9, true); bottle(K, P, 0.05, 0.54, 0.65, 1.1);
    },
  },
  items: [
    ['bar_soffit', 0, 0, 0, { z0: -7.4, z1: -5.95 }],
    ['bar_ceil', 0, 0, 0, { js: [-0.05, -1.55, -3.05, -4.55, -6.05, -7.55, -8.08] }],
    // 奥の壁: 戸棚 → 酒びんの棚(左右は天井まで・まん中は鏡+ネオン)。柱の間に3つの区画
    ['bar_backCab', -2.275, -7.92, 0, { w: 1.85 }],
    ['bar_backCab', 0, -7.92, 0, { w: 1.9 }],
    ['bar_backCab', 2.275, -7.92, 0, { w: 1.85 }],
    ['bar_shelves', -2.275, -8.05, 0, { w: 1.85, h: 2.32, n: 6, y0: 0.97 }],
    ['bar_shelves', 2.275, -8.05, 0, { w: 1.85, h: 2.32, n: 6, y0: 0.97 }],
    ['bar_shelves', 0, -8.05, 0, { w: 1.9, h: 1.62, n: 4, y0: 0.97, mirror: true }],
    ['bar_neon', 0, -8.19, 0, { y: 2.62, w: 1.86, h: 0.66 }],
    // 左の壁: 寝かせた びんの棚 / 右の壁: ワインの冷蔵庫
    ['bar_backCab', -2.92, -6.75, 1, { w: 1.5, bare: true }],
    ['bar_wineRack', -3.04, -6.75, 1, { w: 1.43, h: 1.82, y: 0.97 }],
    ['bar_cooler', 2.88, -6.4, 3], ['bar_cooler', 2.88, -7.15, 3],
    // カウンター(柱をはさんで2つ。右の柱が はしの柱)と、天井からのランプ
    ['bar_counter', -2.275, -5.4, 0, { w: 1.85 }], ['bar_counter', 0, -5.4, 0, { w: 1.9, tap: 0.42 }],
    ['bar_pendant', -2.2, -4.55, 0, { top: 3.3, len: 0.95 }], ['bar_pendant', -1.1, -4.55, 0, { top: 3.3, len: 0.95 }],
    ['bar_pendant', 0, -4.55, 0, { top: 3.3, len: 0.95 }], ['bar_pendant', 1.1, -4.55, 0, { top: 3.3, len: 0.95 }],
    ['bar_pendant', -0.7, -3.05, 0, { top: 3.3, len: 0.8 }],
    // 背の高いいす
    ['bar_stool', -2.75, -4.55, 0], ['bar_stool', -2.15, -4.55, 0], ['bar_stool', -1.55, -4.55, 0],
    ['bar_stool', -0.62, -4.55, 0], ['bar_stool', 0, -4.55, 0], ['bar_stool', 0.62, -4.55, 0],
    // 手前: たる・丸テーブル・ソファ席
    ['bar_barrel', 0.95, -1.95, 0], ['bar_barrel', 0.95, -1.95, 0, { y: 0.82 }],
    ['bar_hightable', -0.7, -2.35, 0], ['bar_stool', -1.3, -2.2, 1, { back: true, color: 0x2a2a2e }], ['bar_hightable', 0.25, -3.05, 0],
    ['bar_booth', 2.75, -3.3, 3, { w: 1.2, color: 0x2a3a30 }],
  ],
};
