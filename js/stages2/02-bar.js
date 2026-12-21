// 2面「夜のバー」(v2・エリア5つ)
//   エリア1 バー → 左の壁が はじけて エリア2 酒蔵(大だる・小だるの棚・試飲の机)→ ふり返ると エリア3 カラオケ個室(大きな画面・機械)
//   → 右の壁が はじけて エリア4 ビリヤードとダーツ → ふり返ると エリア5 蒸留所(銅の大がま・さいご)。
//   エリア1: 奥の壁いっぱいに 酒びんの棚と鏡、手前に長いカウンター。
//   レンガの柱が4本(手前の2本はカウンターの間を通る)。柱を壊すと天井と下がり天井が落ちる。暗めで あたたかい光。書き方は docs/stage-guide-v2.md
//   カメラに映らない物・天井の板・壁の布は { free: true }(こわせるが「のこり○個」に数えない)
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


// 立てた円(x-y の面)= 八角形に近い板。cy = まん中の高さ、cz = 厚みの まん中、d = 厚さ
function discV(K, P, B, cx, cy, cz, r, d, mat, col) {
  for (const [yc, bh, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, cy + yc * r - bh * r / 2, cz, w, bh * r + 0.002, d, mat, col, [w > 0.7 ? w / 2 : w, bh * r + 0.002, d]);
  }
}
// 寝かせた円(x-z の面)= 八角形に近い板。y0 = 下の高さ
function disk(K, P, B, cx, y0, cz, r, h, mat, col) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) {
    const w = 2 * r * hw;
    P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, [w > 0.7 ? w / 2 : w, h, bw * r + 0.002]);
  }
}
// 寝かせた円(5本の帯で もっと丸く)。ふちの帯は 明るい色 edge
function disk5(K, P, B, cx, y0, cz, r, h, mat, col, edge) {
  for (const zc of [-0.8, -0.4, 0, 0.4, 0.8]) {
    const w = 2 * r * Math.sqrt(Math.max(0.12, 1 - zc * zc));
    P.b(B, cx, y0, cz + zc * r, w, h, 0.4 * r + 0.004, mat, Math.abs(zc) > 0.5 ? edge : col, [w > 0.8 ? w / 2 : w, h, 0.4 * r + 0.004]);
  }
}
// 寝かせた たる(じく = x)。n 枚の 横の板を 積んで 丸く(まん中ほど ふくらむ)。前(+x)に 木口の ふたと 鉄の たが
function cask(K, P, B, cx, len, cy, cz, r, n, big) {
  const wood = big ? 0x7a4a26 : 0x6a3e20, lid = big ? 0x5a3418 : 0x4e2e16, hoop = 0x23201c;
  for (let i = 0; i < n; i++) {
    const t = -1 + (i + 0.5) * 2 / n, hw = r * Math.sqrt(1 - t * t) * 1.04, y0 = cy - r + i * 2 * r / n, hh = 2 * r / n + 0.002;
    const cz2 = Math.min(2 * hw, big ? 0.4 : 0.8);
    P.b(B, cx, y0, cz, len, hh, 2 * hw, 'wood', i % 2 ? wood : wood + 0x060402, [big ? 0.34 : len, hh, cz2]);
    P.b(B, cx + len / 2 + 0.01, y0, cz, 0.02, hh, 2 * hw * 0.92, 'wood', lid, [0.02, hh, cz2]);   // 木口の ふた
    for (const hx of (big ? [-len * 0.42, -len * 0.14, len * 0.14, len * 0.42] : [-len * 0.36, len * 0.36])) P.b(B, cx + hx, y0 - 0.002, cz, big ? 0.07 : 0.05, hh + 0.006, 2 * hw + 0.03, 'metal', hoop, 1);
  }
  if (big) {   // 大だるの せん(真ちゅう)と ふたの 金の輪
    P.b(B, cx + len / 2 + 0.02, cy - r * 0.62, cz, 0.12, 0.08, 0.08, 'gold', 0xc49636, 1);
    P.b(B, cx + len / 2 + 0.1, cy - r * 0.7, cz, 0.04, 0.1, 0.04, 'gold', 0xc49636, 1);
    P.b(B, cx + len / 2 + 0.06, cy - r * 0.62 + 0.07, cz, 0.03, 0.12, 0.12, 'gold', 0xd4a640, 1);   // せんの とって
    discV(K, { b: (b, x, y, z, w, h, d, m, c, cl) => P.b(b, cx + len / 2 + 0.025, y, cz + x, d, h, w, m, c, Array.isArray(cl) ? [cl[2], cl[1], cl[0]] : cl) }, B, 0, cy + 0.05, 0, r * 0.42, 0.012, 'gold', 0xc49636);
    discV(K, { b: (b, x, y, z, w, h, d, m, c, cl) => P.b(b, cx + len / 2 + 0.03, y, cz + x, d, h, w, m, c, Array.isArray(cl) ? [cl[2], cl[1], cl[0]] : cl) }, B, 0, cy + 0.05, 0, r * 0.36, 0.012, 'wood', lid);
  } else P.b(B, cx + len / 2 + 0.025, cy - r * 0.4, cz, 0.02, 0.05, 0.05, 'wood', 0x2a1a0e, 1);   // 小さい せん
}

export default {
  id: 'v2-bar', no: 2,
  title: '夜のバー', sub: 'バー → 酒蔵 → カラオケ → ビリヤード → 蒸留所',
  color: '#5a2a3a', hp: 1.06, backdrop: 'night', starTime: 12,
  camera: { pos: [0, 1.62, -0.4], look: [0, 1.62, -7], fov: 60 },
  light: { sky: '#ffcf9a', ground: '#2a1610', skyPower: 0.42, sunPower: 0.0, bg: '#050304',
    points: [{ pos: [0, 2.5, -4.6], color: '#ffad5a', power: 8, distance: 9 }, { pos: [-7.5, 2.4, -3.6], color: '#ffa850', power: 9, distance: 9 }] },
  spot: { pos: [0, 3.2, -2.0], target: [0, 0.9, -6.4], power: 55, angle: 1.05 },
  blast: 0.43,
  bgm: { tempo: 92, key: 'F', mood: 'groove' },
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
      if (o.mirror) { const M = K.body('bar_mirror', { shatter: true, stick: true }); P.b(M, 0, y0, -0.135, w - 0.12, h - 0.08, 0.02, 'glass', 0xa8bcc8, [0.12, 0.12, 0.02]); }
      else P.b(F, 0, y0, -0.14, w - 0.12, h - 0.08, 0.02, 'wood', 0x24140c, [0.4, h / 6, 0.02]);
      const gap = (h - 0.12) / n;
      for (let r = 0; r < n; r++) {
        const y = y0 + 0.04 + r * gap;
        // 鏡の区画はガラスの棚板(当たると割れて びんが落ちる)。左右は木の棚板(当たった所だけ欠ける)
        if (o.mirror) { const G = K.body('bar_shelfglass', { shatter: true, stick: true }); P.b(G, 0, y, 0.01, w - 0.12, 0.02, 0.26, 'glass', 0xcfe6ec, [0.12, 0.02, 0.13]); }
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
      // かさ: うすい輪を 10段 重ねて 上から 下へ なめらかに 広がる(角を 落とした 八角形)。段が 小さいので カクカク しない
      const n = 10, H = 0.22, y1 = top - len;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, w = 0.06 + 0.28 * Math.pow(t, 0.6), y = y1 - (k + 1) * H / n, h = H / n;
        P.b(L, 0, y, 0, w, h, w * 0.6, 'gold', 0xb8862e, 1);
        P.b(L, 0, y + 0.001, 0, w * 0.6, h - 0.002, w, 'gold', 0xb8862e, 1);
        P.b(L, 0, y + 0.002, 0, w * 0.86, h - 0.004, w * 0.86, 'gold', 0xa87a28, 1);
      }
      P.b(L, 0, y1 - H - 0.012, 0, 0.27, 0.014, 0.17, 'lamp', 0xffc070, 1);   // 下の 光る 面(八角形)
      P.b(L, 0, y1 - H - 0.011, 0, 0.17, 0.012, 0.27, 'lamp', 0xffc070, 1);
      P.b(L, 0, y1 - H - 0.01, 0, 0.23, 0.01, 0.23, 'lamp', 0xffd890, 1);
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
      const B = K.body('bar_barrel', { snd: 'barrel', once: 'barrel_burst' }), wd = 0x7a4a26, h = 0.82;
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
      const G = K.body('bar_coolerglass', { shatter: true, stick: true }); P.b(G, 0, 0.12, 0.31, 0.6, 1.68, 0.02, 'glass', 0xbfe0f0, [0.1, 0.1, 0.02]);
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

    // ======== エリア2: 酒蔵(ワインセラー) ========
    // 寝かせた たる(じくが x の向き・丸い面が +x を向く)。cx = まん中、len = 長さ、cy = じくの高さ、r = 半径
    bar_cask(K, P, o) {
      const B = K.body(o.big ? 'bar_bigcask' : 'bar_cask', { snd: 'barrel', once: 'barrel_burst', landSnd: 'heavy_land' });
      cask(K, P, B, 0, o.len || 0.7, o.cy || 0.36, 0, o.r || 0.36, o.n || 7, o.big);
    },
    // 大だるを乗せる 木の台(2つの まくら木と くさび)。len = たるの長さ
    bar_cradle(K, P, o) {
      const C = K.body('bar_cradle', { snd: 'wood' }), len = o.len, r = o.r, h = o.h;
      for (const x of [-len / 2 + 0.3, len / 2 - 0.3]) {
        P.b(C, x, 0, 0, 0.26, h, r * 1.5, 'wood', 0x3a2414, [0.26, h, 0.35]);
        P.b(C, x, h, 0, 0.26, 0.012, r * 1.5, 'wood', 0x3a2414, [0.26, 0.012, 0.35]);
        for (const s of [-1, 1]) {   // くさび(たるが 転がらないように)。2段目の はり出しの下
          P.b(C, x, h, s * r * 0.48, 0.24, 0.2, 0.24, 'wood', 0x4a2e18, 1);
        }
      }
      P.b(C, 0, 0, 0, len - 0.4, 0.1, 0.16, 'wood', 0x2e1c10, [0.4, 0.1, 0.16]);   // 台を つなぐ 横木
    },
    // 小だるの 2段の棚(じくが x の向き)。len = 棚の長さ(x)、n = 1段の たるの数
    bar_caskRack(K, P, o) {
      const L = o.len, n = o.n, R = K.body('bar_caskrack', { snd: 'wood' }), r = 0.33, gap = L / n, y1 = 0.12, y2 = y1 + 2 * r + 0.1;
      for (const z of [-0.24, 0.24]) P.b(R, 0, 0, z, L, y1, 0.1, 'wood', 0x3a2414, [0.5, y1, 0.1]);   // 下の まくら木
      for (let i = 0; i <= n; i++) {
        const x = -L / 2 + i * gap;
        for (const z of [-0.34, 0.34]) P.b(R, x, 0, z, 0.08, y2 + 0.05, 0.08, 'wood', 0x2e1c10, [0.08, (y2 + 0.05) / 3, 0.08]);   // 柱
      }
      for (const z of [-0.34, 0.34]) P.b(R, 0, y2, z, L + 0.08, 0.05, 0.1, 'wood', 0x3a2414, [0.5, 0.05, 0.1]);   // 2段目の はり
      for (const z of [-0.26, 0.26]) P.b(R, 0, y2 + 0.05, z, L, 0.04, 0.2, 'wood', 0x4a2e18, [0.5, 0.04, 0.2]);   // 2段目の 板(はりの上に乗る)
      for (let i = 0; i < n; i++) {
        const x = -L / 2 + (i + 0.5) * gap;
        for (const [y0, k] of [[y1, 0], [y2 + 0.09, 1]]) {
          if (o.skip && o.skip.includes(i * 2 + k)) continue;
          const B = K.body('bar_cask', { snd: 'barrel', once: 'barrel_burst', landSnd: 'heavy_land' });
          cask(K, P, B, x, gap - 0.12, y0 + r, 0, r, 5, false);
        }
      }
    },
    // 試飲の 長いテーブル(太い木・ろうそく・グラス・びん・コルク抜き)と 丸いす
    bar_tasting(K, P, o) {
      const T = K.body('bar_tasting', { snd: 'wood' }), w = o.w || 1.8, d = 0.8;
      for (const x of [-w / 2 + 0.12, w / 2 - 0.12]) for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) P.b(T, x, 0, z, 0.12, 0.74, 0.12, 'wood', 0x2e1c10, [0.12, 0.37, 0.12]);
      for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) P.b(T, 0, 0.2, z, w - 0.2, 0.06, 0.06, 'wood', 0x2e1c10, [0.4, 0.06, 0.06]);   // 脚を つなぐ 横木
      for (let i = 0; i < 6; i++) P.b(T, -w / 2 + (i + 0.5) * w / 6, 0.74, 0, w / 6 - 0.008, 0.08, d, 'wood', i % 2 ? 0x5a3820 : 0x62402a, [w / 6, 0.08, 0.27]);   // 6枚の 厚い板(すき間が 継ぎ目に見える)
      // 上の物
      const C = K.body('bar_candle3', { lamp: true });
      P.b(C, 0, 0.82, 0, 0.22, 0.03, 0.1, 'metal', 0x2a2420, 1);
      for (const x of [-0.07, 0, 0.07]) { P.b(C, x, 0.85, 0, 0.035, 0.1 + (x ? 0 : 0.04), 0.035, 'paper', 0xf2ead8, 1); P.b(C, x, 0.95 + (x ? 0 : 0.04), 0, 0.02, 0.03, 0.02, 'lamp', 0xffb050, 1); }
      wineGlass(K, P, -0.55, 0.82, 0.18); wineGlass(K, P, -0.35, 0.82, -0.15); wineGlass(K, P, 0.42, 0.82, 0.2); wineGlass(K, P, 0.62, 0.82, -0.12);
      bottle(K, P, -0.2, 0.82, 0.18, 1.1); bottle(K, P, 0.25, 0.82, -0.2, 1.1);
      const S = K.body('bar_corkscrew'); P.b(S, 0.12, 0.82, 0.25, 0.12, 0.015, 0.03, 'chrome', 0xc8cacc, 1);
      const BK = K.body('bar_ledger'); P.b(BK, -0.7, 0.82, -0.1, 0.26, 0.05, 0.2, 'paper', 0x4a1a14, 1); P.b(BK, -0.7, 0.87, -0.1, 0.24, 0.004, 0.18, 'paper', 0xe8dcc0, 1);
      for (const x of [-w / 2 + 0.35, w / 2 - 0.35]) for (const s of [-1, 1]) {
        const ST = K.body('bar_stoolwood');
        for (const dx of [-0.11, 0.11]) for (const dz of [-0.11, 0.11]) P.b(ST, x + dx, 0, s * 0.68 + dz, 0.05, 0.44, 0.05, 'wood', 0x2e1c10, 1);
        P.b(ST, x, 0.44, s * 0.68, 0.34, 0.05, 0.34, 'wood', 0x5a3820, [0.17, 0.05, 0.17]);
      }
    },
    // ワインの木箱(すきまのある板・中に びんの首が 並ぶ・横に 焼き印)
    bar_crate(K, P, o) {
      const C = K.body('bar_crate', { snd: 'wood' }), w = 0.62, h = 0.34, d = 0.46, c = o.c || 0x9a6a3a;
      P.b(C, 0, 0, 0, w, 0.03, d, 'wood', c - 0x101008, [0.31, 0.03, 0.23]);   // 底
      for (const z of [-d / 2 + 0.015, d / 2 - 0.015]) for (let k = 0; k < 3; k++) P.b(C, 0, 0.03 + k * 0.105, z, w, 0.09, 0.03, 'wood', k % 2 ? c : c + 0x080604, [0.31, 0.09, 0.03]);   // 前後の 板(すきま)
      for (const x of [-w / 2 + 0.015, w / 2 - 0.015]) P.b(C, x, 0.03, 0, 0.03, h - 0.03, d - 0.06, 'wood', c, [0.03, 0.31, 0.2]);
      P.b(C, 0, 0.13, d / 2 + 0.002, 0.2, 0.08, 0.004, 'wood', 0x3a2414, 1);   // 焼き印
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {   // 中の びん(首だけ 見える)
        const B = K.body('bar_bottle'); const x = -0.21 + i * 0.14, z = -0.09 + j * 0.18;
        P.b(B, x, 0.03, z, 0.08, 0.3, 0.08, 'bottle', pick([0x1f3a1e, 0x3a1410, 0x22301e]), 1);
        P.b(B, x, 0.33, z, 0.03, 0.08, 0.03, 'bottle', 0x1f3a1e, 1); P.b(B, x, 0.41, z, 0.034, 0.03, 0.034, 'gold', pick(CAP), 1);
      }
    },
    // 鉄の つりランプ(小梁から くさりで)。top = 小梁の下
    bar_lantern(K, P, o) {
      const L = K.body('bar_lantern', { stick: true, lamp: true, landSnd: 'glass_small' }), top = o.top, len = o.len || 0.7, y = top - len;
      P.b(L, 0, y, 0, 0.02, len, 0.02, 'metal', 0x1a1816, [0.02, 0.35, 0.02]);
      // 採点10回目: 光る箱が 大きくて 黄色い四角い棒に 見えた → 三角屋根・あめ色の ガラス・中に 小さい電球の ランタンに
      P.b(L, 0, y - 0.03, 0, 0.06, 0.05, 0.06, 'metal', 0x1a1816, 1);   // 屋根の てっぺん(つり輪)
      P.b(L, 0, y - 0.07, 0, 0.14, 0.04, 0.14, 'metal', 0x1a1816, 1);   // 屋根(上の段)
      P.b(L, 0, y - 0.11, 0, 0.24, 0.04, 0.24, 'metal', 0x1a1816, 1);   // 屋根(下の段・ひさし)
      for (const [dx, dz] of [[-0.085, -0.085], [0.085, -0.085], [-0.085, 0.085], [0.085, 0.085]]) P.b(L, dx, y - 0.37, dz, 0.022, 0.26, 0.022, 'metal', 0x1a1816, 1);   // わくの 4本の柱
      P.b(L, 0, y - 0.36, 0, 0.16, 0.24, 0.16, 'glass', 0xf0c070, 1);   // あめ色の ガラス
      P.b(L, 0, y - 0.29, 0, 0.06, 0.09, 0.06, 'lamp', 0xffc070, 1);   // 中の 小さい 電球
      P.b(L, 0, y - 0.335, 0, 0.03, 0.045, 0.03, 'metal', 0x3a3430, 1);   // 電球の 口金
      P.b(L, 0, y - 0.4, 0, 0.2, 0.03, 0.2, 'metal', 0x1a1816, 1);   // 底
      P.b(L, 0, y - 0.44, 0, 0.06, 0.04, 0.06, 'metal', 0x1a1816, 1);   // 底の 飾り
    },
    // たるの上の 木の札(壁に つける・金の ふちと 丸い焼き印)
    bar_plaque(K, P) {
      const F = K.body('bar_plaque', { stick: true });
      P.b(F, 0, 0, 0, 1.3, 0.42, 0.05, 'wood', 0x5a3820, [0.33, 0.21, 0.05]);
      P.b(F, 0, 0.36, 0.03, 1.24, 0.03, 0.012, 'gold', 0xc49636, [0.4, 0.03, 0.012]);
      P.b(F, 0, 0.03, 0.03, 1.24, 0.03, 0.012, 'gold', 0xc49636, [0.4, 0.03, 0.012]);
      for (const [x, w] of [[0, 0.18], [0, 0.12]]) P.b(F, x, 0.21 - w / 2, 0.03 + (w < 0.15 ? 0.006 : 0), w, w, 0.006, 'wood', w < 0.15 ? 0x5a3820 : 0x24140a, 1);
      for (const s of [-1, 1]) P.b(F, s * 0.4, 0.17, 0.03, 0.26, 0.06, 0.006, 'wood', 0x24140a, 1);   // 焼き印の 線
    },
    // おけ(たるの せんの下)と 手おしの台車
    bar_tub(K, P) {
      const T = K.body('bar_tub', { snd: 'wood' });
      disk(K, P, T, 0, 0, 0, 0.22, 0.26, 'wood', 0x6a4426);
      for (const y of [0.05, 0.19]) disk(K, P, T, 0, y, 0, 0.235, 0.025, 'metal', 0x2a2420);
    },
    bar_handcart(K, P) {
      const C = K.body('bar_handcart', { snd: 'metal' });
      for (const s of [-1, 1]) { P.b(C, s * 0.22, 0, 0, 0.04, 1.3, 0.04, 'metal', 0x2a2c30, [0.04, 0.33, 0.04]); P.b(C, s * 0.27, 0, 0, 0.06, 0.2, 0.2, 'rubber', 0x111114, 1); }
      P.b(C, 0, 0.1, 0.12, 0.5, 0.03, 0.26, 'metal', 0x3a3c40, [0.25, 0.03, 0.26]);
      for (const y of [0.5, 0.9]) P.b(C, 0, y, 0, 0.44, 0.03, 0.03, 'metal', 0x2a2c30, 1);
      P.b(C, 0, 1.3, 0, 0.5, 0.04, 0.04, 'rubber', 0x111114, 1);
      const K2 = K.body('bar_cask', { snd: 'barrel', once: 'barrel_burst' });
      P.b(K2, 0, 0.13, 0.12, 0.34, 0.5, 0.34, 'wood', 0x7a4a26, [0.17, 0.25, 0.17]);
      for (const y of [0.18, 0.52]) P.b(K2, 0, y, 0.12, 0.37, 0.04, 0.37, 'metal', 0x2a2420, 1);
    },

    // ======== エリア3: カラオケ個室 ========
    // 大きな画面(壁に かける)。黒いふち・光る画面(歌の字幕の 色の帯)・細かく割れる 前のガラス
    bar_kscreen(K, P) {
      const F = K.body('bar_ktv', { stick: true, snd: 'plastic', landSnd: 'tv_break' }), w = 2.4, h = 1.36;
      P.b(F, 0, 0, -0.08, w + 0.12, h + 0.12, 0.1, 'plastic', 0x101014, [0.3, 0.3, 0.1]);
      P.b(F, 0, 0.04, -0.03, w, h, 0.02, 'screen', 0x1a2a6a, [0.2, 0.17, 0.02]);
      // 画面の絵: 上は 夜空のような青、下に 歌の字幕の帯(白 → 歌った所は 桃色)、まん中に 丸い光
      P.b(F, 0, 0.5, -0.016, w - 0.1, 0.8, 0.008, 'screen', 0x2a4aa8, [0.3, 0.2, 0.008]);
      discV(K, P, F, 0.55, 0.98, -0.008, 0.26, 0.006, 'screen', 0xffc26a);
      for (const [x, y, ww, c] of [[-0.25, 0.3, 1.5, 0xf4f4ff], [-0.6, 0.3, 0.8, 0xff5aa8], [0.1, 0.13, 1.7, 0xf4f4ff]]) P.b(F, x, y, -0.006, ww, 0.07, 0.006, 'screen', c, [0.25, 0.07, 0.006]);
      P.b(F, -0.95, 1.15, -0.006, 0.32, 0.08, 0.006, 'screen', 0xffffff, [0.16, 0.08, 0.006]);   // 曲の番号の 枠
      const G = K.body('bar_ktvglass', { shatter: true, stick: true, once: 'glass_fine' });
      P.b(G, 0, 0.04, -0.012, w, h, 0.006, 'glass', 0xb8d4ec, [0.1, 0.1, 0.006]);
      const L = K.body('bar_ktvled', { stick: true }); P.b(L, 0, -0.03, -0.05, w + 0.1, 0.05, 0.04, 'led', 0x8a5cff, [0.4, 0.05, 0.04]);
    },
    // カラオケの機械の棚(低い黒い棚・機械3台・光る数字・つまみ・マイク立て)。前 = +z
    bar_krack(K, P) {
      const R = K.body('bar_krack', { snd: 'metal' }), w = 1.5;
      P.b(R, 0, 0, 0, w, 0.08, 0.5, 'metal', 0x0c0c0e, [0.3, 0.08, 0.25]);
      for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) P.b(R, x, 0.08, 0, 0.06, 0.82, 0.5, 'wood', 0x18181c, [0.06, 0.27, 0.25]);
      P.b(R, 0, 0.08, -0.23, w - 0.12, 0.82, 0.04, 'wood', 0x18181c, [0.3, 0.27, 0.04]);
      P.b(R, 0, 0.9, 0, w, 0.04, 0.5, 'wood', 0x222228, [0.3, 0.04, 0.25]);
      const M = [[0.08, 0x1c1c20, 'amp'], [0.33, 0x2a2a30, 'main'], [0.58, 0x1c1c20, 'deck']];
      for (const [y, c, k] of M) {
        const U = K.body('bar_kunit', { snd: 'server_spark', once: 'karaoke_die' });
        P.b(U, 0, y, 0.0, w - 0.14, 0.25, 0.44, 'metal', c, [0.34, 0.25, 0.22]);
        P.b(U, -0.42, y + 0.07, 0.222, 0.34, 0.1, 0.008, 'screen', k === 'main' ? 0xff7a2a : 0x3ae0ff, [0.17, 0.1, 0.008]);   // 光る 数字の窓
        for (let i = 0; i < 6; i++) P.b(U, 0.0 + i * 0.09, y + 0.09, 0.222, 0.045, 0.045, 0.03, 'chrome', 0xc0c3c8, 1);   // つまみ
        P.b(U, 0.58, y + 0.08, 0.222, 0.02, 0.02, 0.01, 'led', k === 'amp' ? 0xff3030 : 0x40ff80, 1);
        for (let i = 0; i < 3; i++) P.b(U, -0.1 + i * 0.03, y + 0.03, 0.222, 0.012, 0.18, 0.004, 'metal', 0x0a0a0c, 1);   // すき間の筋
      }
      // 上: マイク立てと マイク2本・リモコン
      const MK = K.body('bar_mics', { snd: 'metal' });
      P.b(MK, 0.4, 0.94, 0.05, 0.34, 0.06, 0.16, 'plastic', 0x101014, [0.17, 0.06, 0.16]);
      for (const x of [0.32, 0.48]) { P.b(MK, x, 1.0, 0.05, 0.05, 0.2, 0.05, 'metal', x < 0.4 ? 0xd8d8e0 : 0x2a2a30, 1); P.b(MK, x, 1.2, 0.05, 0.07, 0.08, 0.07, 'metal', 0x9a9ca4, 1); }
      const RC = K.body('bar_remote'); P.b(RC, -0.3, 0.94, 0.08, 0.3, 0.02, 0.22, 'plastic', 0x222226, 1); P.b(RC, -0.3, 0.96, 0.08, 0.26, 0.004, 0.18, 'screen', 0x6ab0ff, 1);
    },
    // 柱の形の スピーカー(床に立つ)
    bar_kspeaker(K, P) {
      const S = K.body('bar_kspk', { snd: 'speaker_blow', landSnd: 'heavy_land' });
      P.b(S, 0, 0, 0, 0.36, 0.05, 0.36, 'metal', 0x111114, 1);
      P.b(S, 0, 0.05, 0, 0.3, 1.5, 0.3, 'wood', 0x16161a, [0.15, 0.25, 0.15]);
      for (let i = 0; i < 4; i++) { discV(K, P, S, 0, 0.32 + i * 0.32, 0.16, 0.1, 0.02, 'rubber', 0x26262a); discV(K, P, S, 0, 0.32 + i * 0.32, 0.175, 0.055, 0.01, 'metal', 0x4a4a52); }
      P.b(S, 0, 1.48, 0.155, 0.04, 0.02, 0.01, 'led', 0x40a0ff, 1);
    },
    // ソファ(長い・ボタンどめ・ひじかけ)。w = 長さ。前 = +z
    bar_ksofa(K, P, o) {
      const S = K.body('bar_ksofa', { snd: 'soft' }), w = o.w, c = o.color || 0x3a1a4a, c2 = o.c2 || 0x4a2458;
      P.b(S, 0, 0, 0, w, 0.1, 0.72, 'wood', 0x0e0a10, [0.4, 0.1, 0.36]);
      P.b(S, 0, 0.1, 0.02, w, 0.3, 0.68, 'fabric', c, [0.3, 0.15, 0.34]);
      const n = Math.max(2, Math.round(w / 0.62));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + (i + 0.5) * w / n;
        P.b(S, x, 0.4, 0.05, w / n - 0.03, 0.1, 0.6, 'fabric', c2, [0.3, 0.1, 0.3]);   // 座の クッション
        P.b(S, x, 0.42, -0.26, w / n - 0.03, 0.5, 0.14, 'fabric', c2, [0.3, 0.25, 0.14]);   // 背の クッション
        for (const dx of [-0.12, 0.12]) P.b(S, x + dx, 0.66, -0.188, 0.025, 0.025, 0.01, 'fabric', 0x22102a, 1);   // ボタン
      }
      P.b(S, 0, 0.4, -0.34, w, 0.6, 0.08, 'fabric', c, [0.3, 0.3, 0.08]);   // 背もたれの 外
      P.b(S, 0, 0.98, -0.34, w, 0.03, 0.09, 'gold', 0xc49636, [0.4, 0.03, 0.09]);
    },
    // 低いテーブル(ガラスの天板・金の わく)と 上の小物(グラス・マラカス・タンバリン・曲の本・氷の おけ)
    bar_ktable(K, P) {
      const T = K.body('bar_ktable', { snd: 'metal' }), w = 1.4, d = 0.7;
      for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const z of [-d / 2 + 0.04, d / 2 - 0.04]) P.b(T, x, 0, z, 0.05, 0.42, 0.05, 'gold', 0xc49636, [0.05, 0.21, 0.05]);
      P.b(T, 0, 0.38, -d / 2 + 0.04, w, 0.04, 0.04, 'gold', 0xc49636, [0.35, 0.04, 0.04]); P.b(T, 0, 0.38, d / 2 - 0.04, w, 0.04, 0.04, 'gold', 0xc49636, [0.35, 0.04, 0.04]);
      P.b(T, 0, 0.12, 0, w - 0.1, 0.02, d - 0.1, 'wood', 0x1a1a1e, [0.33, 0.02, 0.3]);   // 下の 棚板
      const G = K.body('bar_ktglass', { shatter: true, once: 'glass_fine' });
      P.b(G, 0, 0.42, 0, w, 0.02, d, 'glass', 0xc8e0ec, [0.1, 0.02, 0.1]);
      const y = 0.44;
      for (const [x, z, c] of [[-0.5, 0.15, 0xff5a7a], [-0.35, -0.12, 0x5ad0ff], [0.3, 0.18, 0xffd040], [0.48, -0.1, 0x9aff6a]]) {
        const C = K.body('bar_kglass', { shatter: true }); P.b(C, x, y, z, 0.08, 0.14, 0.08, 'glass', 0xeaf6fa, 1); P.b(C, x, y + 0.01, z, 0.065, 0.09, 0.065, 'bottle', c, 1);
      }
      const IB = K.body('bar_icebucket', { snd: 'metal' }); P.b(IB, 0.05, y, -0.05, 0.22, 0.2, 0.22, 'chrome', 0xd0d4d8, [0.11, 0.2, 0.11]); for (let i = 0; i < 4; i++) P.b(IB, -0.01 + (i % 2) * 0.1, y + 0.2, -0.1 + (i >> 1) * 0.1, 0.06, 0.05, 0.06, 'glass', 0xeef8ff, 1);
      const TB = K.body('bar_tambourine', { snd: 'gold_clang' });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.b(TB, -0.15 + Math.cos(a) * 0.12, y, 0.22 + Math.sin(a) * 0.12, 0.07, 0.04, 0.07, i % 2 ? 'gold' : 'plastic', i % 2 ? 0xd4a640 : 0xe83a4a, 1); }
      const MR = K.body('bar_maracas'); for (const [x, c] of [[0.25, 0xff8a2a], [0.38, 0x3ac0ff]]) { P.b(MR, x, y, 0.05, 0.1, 0.08, 0.1, 'plastic', c, 1); P.b(MR, x, y + 0.02, 0.15, 0.02, 0.02, 0.14, 'plastic', 0xf0e8d0, 1); }
      const BK = K.body('bar_songbook'); P.b(BK, -0.15, y, -0.2, 0.3, 0.06, 0.22, 'paper', 0x2a2a6a, 1); P.b(BK, -0.15, y + 0.06, -0.2, 0.28, 0.004, 0.2, 'paper', 0xf0e0f8, 1);
    },
    // ミラーボール(小さい・くさり1本)
    bar_kball(K, P, o) {
      const B = K.body('bar_kball', { stick: true, landSnd: 'glass_big' }), r = 0.2, cy = o.cy, top = o.top;
      P.b(B, 0, cy + r - 0.012, 0, 0.03, top - cy - r + 0.012, 0.03, 'chrome', 0x9a9ca2, 1);
      for (let i = 0; i < 6; i++) { const t = -1 + (i + 0.5) * 2 / 6; disk(K, P, B, 0, cy - r + i * 2 * r / 6, 0, r * Math.sqrt(1 - t * t) * 1.04, 2 * r / 6, 'chrome', i % 2 ? 0xf4f6fa : 0xdde2ec); }
    },
    // 天井の 色つきライト(レールに 4つ)。top = 天井の下
    bar_krail(K, P, o) {
      const R = K.body('bar_krail', { stick: true }), w = o.w, top = o.top;
      P.b(R, 0, top - 0.05, 0, w, 0.05, 0.08, 'metal', 0x1a1a1e, [0.4, 0.05, 0.08]);
      [0xff3fa0, 0x3fb8ff, 0xffd040, 0x8a5cff].forEach((c, i) => {
        const L = K.body('bar_kspot', { stick: true, lamp: true }), x = -w / 2 + (i + 0.5) * w / 4;
        P.b(L, x, top - 0.12, 0, 0.05, 0.07, 0.05, 'metal', 0x1a1a1e, 1);
        P.b(L, x, top - 0.3, 0, 0.16, 0.18, 0.16, 'metal', 0x111114, 1);
        P.b(L, x, top - 0.32, 0, 0.12, 0.02, 0.12, 'lamp', c, 1);
      });
    },
    // 壁の 光る線(天井ぎわと 床ぎわ)と 壁紙の たての しま(布の板)。w = 長さ(x)、h = 壁の高さ
    bar_kwall(K, P, o) {
      const W = K.body('bar_kpanel', { stick: true, snd: 'soft' }), w = o.w, h = o.h, n = Math.round(w / 0.4);
      for (let i = 0; i < n; i++) P.b(W, -w / 2 + (i + 0.5) * w / n, 0.12, 0, w / n - 0.012, h - 0.5, 0.03, 'fabric', i % 2 ? (o.c1 || 0x3a1450) : (o.c2 || 0x2a1040), [w / n, (h - 0.5) / 3, 0.03]);
      const N = K.body('bar_kneon', { stick: true, snd: 'neon' });
      P.b(N, 0, h - 0.34, 0.02, w, 0.04, 0.03, 'neon', o.n1 || 0xff3fa0, [0.5, 0.04, 0.03]);
      P.b(N, 0, 0.12, 0.02, w, 0.03, 0.03, 'neon', o.n2 || 0x3fb8ff, [0.5, 0.03, 0.03]);
    },
    // 丸い クッションいす(低い・ボタンどめ)
    bar_kpouf(K, P, o) {
      const S = K.body('bar_kpouf', { snd: 'soft' }), c = o.c || 0xe83a8a;
      disk(K, P, S, 0, 0, 0, 0.24, 0.05, 'wood', 0x111114);
      disk(K, P, S, 0, 0.05, 0, 0.25, 0.3, 'fabric', c);
      disk(K, P, S, 0, 0.35, 0, 0.235, 0.025, 'fabric', c + 0x101010);
      P.b(S, 0, 0.375, 0, 0.04, 0.012, 0.04, 'gold', 0xd4a640, 1);
    },
    // 壁の インターホン(受話器)と 額(色の模様)
    bar_kphone(K, P) {
      const F = K.body('bar_kphone', { stick: true });
      P.b(F, 0, 0, 0, 0.18, 0.26, 0.05, 'plastic', 0xe8e6e0, [0.18, 0.13, 0.05]);
      P.b(F, -0.05, 0.03, 0.03, 0.05, 0.2, 0.04, 'plastic', 0xd0cec8, 1);
      for (let i = 0; i < 6; i++) P.b(F, 0.03 + (i % 2) * 0.04, 0.05 + (i >> 1) * 0.05, 0.03, 0.03, 0.03, 0.01, 'plastic', 0x6a6a70, 1);
    },
    bar_kframe(K, P, o) {
      const F = K.body('bar_kframe', { stick: true }), pal = o.pal || [0xff3fa0, 0x1a1a3a, 0xffd040, 0x3fb8ff];
      P.b(F, 0, 0, 0, 0.7, 0.9, 0.04, 'gold', 0xc49636, [0.35, 0.3, 0.04]);
      P.b(F, 0, 0.05, 0.025, 0.6, 0.8, 0.01, 'paper', pal[1], [0.3, 0.4, 0.01]);
      P.b(F, -0.1, 0.4, 0.032, 0.3, 0.3, 0.005, 'paper', pal[0], 1); P.b(F, 0.12, 0.2, 0.032, 0.2, 0.2, 0.005, 'paper', pal[2], 1); P.b(F, 0, 0.12, 0.032, 0.5, 0.05, 0.005, 'paper', pal[3], 1);
    },
    // ---- ここから エリア4(ビリヤードとダーツ)・エリア5(蒸留所)の物 ----
    // ビリヤード台(長さ x = 2.5・はば z = 1.4。緑の布・木のふち・ポケット・玉15個と白い玉・キュー)
    bar_poolTable(K, P) {
      const T = K.body('bar_pooltable', { snd: 'wood' });
      for (const [x, z] of [[-1.05, -0.5], [1.05, -0.5], [-1.05, 0.5], [1.05, 0.5]]) P.b(T, x, 0, z, 0.16, 0.63, 0.16, 'wood', 0x3a2214, [0.16, 0.21, 0.16]);
      P.b(T, 0, 0.62, 0, 2.5, 0.18, 1.4, 'wood', 0x4a2a18, [0.31, 0.18, 0.35]);
      P.b(T, 0, 0.8, 0, 2.24, 0.02, 1.14, 'fabric', 0x1e6a3a, [0.28, 0.02, 0.285]);
      for (const s of [-1, 1]) { P.b(T, 0, 0.8, s * 0.635, 2.5, 0.08, 0.13, 'wood', 0x5a3220, [0.31, 0.08, 0.13]); P.b(T, s * 1.185, 0.8, 0, 0.13, 0.08, 1.14, 'wood', 0x5a3220, [0.13, 0.08, 0.285]); }
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) P.b(T, -0.9 + i * 0.36, 0.866, s * 0.635, 0.03, 0.024, 0.03, 'gold', 0xe0d0a0, 1);   // ふちの 印
      for (const [x, z] of [[-1.18, -0.63], [1.18, -0.63], [-1.18, 0.63], [1.18, 0.63], [0, -0.63], [0, 0.63]]) P.b(T, x, 0.78, z, 0.13, 0.1, 0.13, 'rubber', 0x0a0a0a, 1);   // ポケット
      const C = [0xf0d030, 0x2a4ac0, 0xd0302a, 0x6a2a8a, 0xf07a20, 0x2a8a4a, 0x8a1e1e, 0x1a1a1a];
      let k = 0;
      for (let r = 0; r < 5; r++) for (let j = 0; j <= r; j++) { const B = K.body('bar_ball', { snd: 'plastic' }); P.b(B, 0.45 + r * 0.062, 0.82, (j - r / 2) * 0.066, 0.06, 0.06, 0.06, 'plastic', C[k % 8], 1); if (k >= 8) P.b(B, 0.45 + r * 0.062, 0.835, (j - r / 2) * 0.066, 0.064, 0.03, 0.064, 'plastic', 0xf4f0e8, 1); k++; }
      const W = K.body('bar_ball', { snd: 'plastic' }); P.b(W, -0.6, 0.82, 0.05, 0.06, 0.06, 0.06, 'plastic', 0xf6f4ee, 1);
      const Q = K.body('bar_cue', { snd: 'wood' }); P.b(Q, -0.25, 0.82, 0.32, 1.4, 0.026, 0.026, 'wood', 0xd0a870, [0.35, 0.026, 0.026]); P.b(Q, -0.85, 0.82, 0.32, 0.3, 0.032, 0.032, 'wood', 0x2a1a10, 1);
    },
    // ビリヤード台の上の 長い つりランプ(緑の かさ・下が光る)
    bar_poolLamp(K, P, o) {
      const L = K.body('bar_poollamp', { stick: true, lamp: true, landSnd: 'glass_small' }), top = o.top, y = top - (o.len || 0.9);
      for (const x of [-0.6, 0.6]) P.b(L, x, y + 0.1, 0, 0.02, top - y - 0.08, 0.02, 'metal', 0x111111, [0.015, 0.4, 0.015]);
      P.b(L, 0, y, 0, 1.7, 0.12, 0.36, 'metal', 0x1e4a2a, [0.34, 0.12, 0.36]);
      P.b(L, 0, y + 0.12, 0, 1.6, 0.04, 0.24, 'metal', 0x16361e, [0.4, 0.04, 0.24]);
      P.b(L, 0, y - 0.02, 0, 1.6, 0.03, 0.3, 'lamp', 0xfff0c8, [0.4, 0.03, 0.3]);
      for (const x of [-0.85, 0.85]) P.b(L, x, y - 0.01, 0, 0.03, 0.14, 0.38, 'gold', 0xc49636, 1);
    },
    // ジュークボックス(木と銀の まるい屋根・光る管・中に レコード・前は ガラス)
    bar_jukebox(K, P) {
      const J = K.body('bar_jukebox', { snd: 'wood', once: 'speaker_blow' });
      P.b(J, 0, 0, 0, 0.92, 1.1, 0.6, 'wood', 0x5a2a18, [0.23, 0.275, 0.3]);
      for (const [w, h] of [[0.86, 0.14], [0.74, 0.12], [0.56, 0.1], [0.34, 0.08]]) { const y = 1.1 + [0, 0.14, 0.26, 0.36][[0.86, 0.74, 0.56, 0.34].indexOf(w)]; P.b(J, 0, y, 0, w, h, 0.58, 'chrome', 0xd0d4d8, [w / 3, h, 0.29]); }
      for (const s of [-1, 1]) P.b(J, s * 0.44, 0.1, 0.27, 0.05, 1.3, 0.05, 'neon', s < 0 ? 0xff4aa0 : 0x4ad0ff, [0.05, 0.26, 0.05]);
      P.b(J, 0, 1.38, 0.29, 0.3, 0.05, 0.03, 'neon', 0xffd040, 1);
      P.b(J, 0, 0.62, 0.27, 0.7, 0.44, 0.03, 'plastic', 0x140c08, [0.35, 0.22, 0.03]);
      for (let i = 0; i < 5; i++) P.b(J, -0.24 + i * 0.12, 0.66, 0.29, 0.1, 0.3, 0.02, 'plastic', [0x1a1a1a, 0xd0302a, 0x1a1a1a, 0x2a4ac0, 0x1a1a1a][i], 1);   // レコード
      P.b(J, 0, 0.12, 0.31, 0.6, 0.36, 0.02, 'metal', 0x8a6a3a, [0.3, 0.18, 0.02]);   // 下の あみ
      for (let i = 0; i < 6; i++) P.b(J, -0.25 + i * 0.1, 0.5, 0.31, 0.06, 0.06, 0.03, 'led', i % 2 ? 0xffd040 : 0xff6a3a, 1);   // ボタン
      const G = K.body('bar_jukeglass', { shatter: true, stick: true, once: 'glass_fine' }); P.b(G, 0, 0.6, 0.3, 0.74, 0.48, 0.012, 'glass', 0xf0e0d0, [0.1, 0.1, 0.012]);
    },
    // ダーツの的(壁の木の箱・まるい的・ささった矢)
    bar_dart(K, P) {
      const B = K.body('bar_dartbox', { stick: true, snd: 'wood' });
      P.b(B, 0, 1.15, 0, 0.72, 0.8, 0.08, 'wood', 0x3a2214, [0.24, 0.27, 0.08]);
      for (const s of [-1, 1]) P.b(B, s * 0.5, 1.15, 0.03, 0.28, 0.8, 0.04, 'wood', 0x4a2a18, [0.28, 0.27, 0.04]);   // 開いた とびら
      const D = K.body('bar_dartboard', { stick: true, snd: 'soft' });
      discV(K, P, D, 0, 1.55, 0.05, 0.25, 0.03, 'rubber', 0x1a1a1a);
      discV(K, P, D, 0, 1.55, 0.07, 0.19, 0.02, 'fabric', 0xe8dcc0);
      discV(K, P, D, 0, 1.55, 0.085, 0.12, 0.02, 'fabric', 0xc0302a);
      discV(K, P, D, 0, 1.55, 0.1, 0.06, 0.02, 'fabric', 0x2a8a4a);
      P.b(D, 0, 1.53, 0.115, 0.04, 0.04, 0.02, 'fabric', 0xc0302a, 1);
      for (const [x, y, c] of [[0.06, 1.6, 0xd0302a], [-0.1, 1.48, 0x2a4ac0], [0.13, 1.45, 0xf0d030]]) P.b(D, x, y, 0.1, 0.02, 0.02, 0.12, 'metal', c, 1);
    },
    // 光る看板(ピンクの わく・青い ぎざぎざ・黄色い星)
    bar_sign(K, P, o) {
      const S = K.body('bar_sign', { stick: true, snd: 'neon' }), y = o.sy || 2.0;
      P.b(S, 0, y, 0, 1.5, 0.6, 0.04, 'plastic', 0x101014, [0.375, 0.3, 0.04]);
      P.b(S, 0, y + 0.52, 0.03, 1.36, 0.03, 0.03, 'neon', 0xff4aa0, [0.34, 0.03, 0.03]); P.b(S, 0, y + 0.05, 0.03, 1.36, 0.03, 0.03, 'neon', 0xff4aa0, [0.34, 0.03, 0.03]);
      for (const s of [-1, 1]) P.b(S, s * 0.665, y + 0.05, 0.03, 0.03, 0.5, 0.03, 'neon', 0xff4aa0, [0.03, 0.25, 0.03]);
      for (let i = 0; i < 6; i++) P.b(S, -0.5 + i * 0.13, y + 0.2 + (i % 2) * 0.14, 0.035, 0.11, 0.03, 0.03, 'neon', 0x4ad0ff, 1);
      for (const [dx, dy, w, h] of [[0.45, 0.3, 0.2, 0.04], [0.45, 0.22, 0.04, 0.2]]) P.b(S, dx, y + dy, 0.035, w, h, 0.03, 'neon', 0xffd040, 1);
    },
    // 点数の 黒板(木のわく・白い字の線)
    bar_chalk(K, P) {
      const B = K.body('bar_chalk', { stick: true, snd: 'wood' });
      P.b(B, 0, 1.0, 0, 1.3, 0.9, 0.05, 'wood', 0x4a2a18, [0.325, 0.3, 0.05]);
      P.b(B, 0, 1.06, 0.03, 1.18, 0.78, 0.012, 'paint', 0x1e2e24, [0.295, 0.26, 0.012]);
      for (let r = 0; r < 5; r++) P.b(B, -0.15 + (r % 2) * 0.05, 1.18 + r * 0.12, 0.04, 0.6 - (r % 3) * 0.1, 0.02, 0.008, 'paint', 0xe8e8e0, 1);
      P.b(B, 0, 1.06, 0.04, 0.02, 0.76, 0.008, 'paint', 0xe8e8e0, 1);
      P.b(B, 0, 0.98, 0.04, 1.2, 0.04, 0.08, 'wood', 0x3a2214, [0.4, 0.04, 0.08]);   // チョーク置き
    },
    // キューの たて(壁・キュー6本・玉の たな)
    bar_cueRack(K, P) {
      const R = K.body('bar_cuerack', { stick: true, snd: 'wood' });
      P.b(R, 0, 0.4, 0, 1.0, 1.4, 0.05, 'wood', 0x4a2a18, [0.25, 0.35, 0.05]);
      P.b(R, 0, 0.45, 0.06, 0.96, 0.05, 0.12, 'wood', 0x3a2214, [0.32, 0.05, 0.12]);
      for (let i = 0; i < 6; i++) { const Q = K.body('bar_cue', { snd: 'wood' }); P.b(Q, -0.4 + i * 0.16, 0.5, 0.07, 0.026, 1.3, 0.026, 'wood', 0xd0a870, [0.026, 0.33, 0.026]); P.b(Q, -0.4 + i * 0.16, 0.5, 0.07, 0.034, 0.3, 0.034, 'wood', 0x2a1a10, 1); }
    },
    // 銅の 蒸留がま(下は れんがの かまど・丸い ふくらみ・細い首・横へ のびる管)
    bar_still(K, P, o) {
      const s = o.s || 1, F = K.body('bar_firebox', { snd: 'concrete', cnt: false });   // かまどは 数えない(かたい石なので)
      P.b(F, 0, 0, 0, 2.0 * s, 0.45, 2.0 * s, 'stone', 0x6a3a2a, [0.33 * s, 0.225, 0.33 * s]);
      P.b(F, 0, 0.05, 1.0 * s, 0.5, 0.28, 0.02, 'lamp', 0xff7a2a, [0.25, 0.14, 0.02]);   // かまどの 火
      const B = K.body('bar_still', { snd: 'metal', landSnd: 'heavy_land' }), R = 0.95 * s, c = 0.45 + R, n = 20;
      for (let i = 0; i < n; i++) {   // 横の段を 細かく(20段)・ふちは 明るい銅色で 丸みを 出す
        const t = -1 + (i + 0.5) * 2 / n, r = R * Math.sqrt(1 - t * t) * 1.04, y = c - R + i * 2 * R / n;
        disk5(K, P, B, 0, y, 0, Math.max(0.25 * s, r), 2 * R / n + 0.002, 'gold', i % 2 ? 0xb8653a : 0xc0703e, i % 2 ? 0xe0925a : 0xe89c62);
      }
      for (const y of [c - R * 0.55, c + R * 0.35]) disk5(K, P, B, 0, y, 0, R * Math.sqrt(1 - ((y - c) / R) ** 2) * 1.07, 0.05, 'gold', 0x8a4a2a, 0x9a5432);   // リベットの 帯(こげ茶)
      for (let i = 0; i < 6; i++) { const r = (0.36 - i * 0.03) * s; disk5(K, P, B, 0, c + R + i * 0.095 - 0.01, 0, r, 0.1, 'gold', 0xb8653a, 0xd88a52); }   // 首の 付け根(すぼまる)
      const nh = 1.1 * s, ny = c + R + 0.55;
      P.b(B, 0, ny, 0, 0.22 * s, nh, 0.22 * s, 'gold', 0xc87a44, [0.22 * s, nh / 4, 0.22 * s]);   // 首
      P.b(B, 0, ny + nh - 0.02, 0, 0.3 * s, 0.06, 0.3 * s, 'gold', 0xd08a50, 1);
      P.b(B, (o.arm || 1.6) / 2, ny + nh - 0.2, 0, o.arm || 1.6, 0.14, 0.14, 'gold', 0xc87a44, [0.4, 0.14, 0.14]);   // 横の 管(コンデンサーへ)
      P.b(B, 0, c, R * 0.98, 0.3 * s, 0.3 * s, 0.06, 'glass', 0xf0c890, 1);   // のぞき窓
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P.b(B, Math.cos(a) * 0.2 * s, c + Math.sin(a) * 0.2 * s - 0.03, R * 0.98 + 0.02, 0.05, 0.05, 0.05, 'chrome', 0xd0d4d8, 1); }
    },
    // コンデンサー(背の高い 銅の筒・下から 管)
    bar_condenser(K, P, o) {
      const C = K.body('bar_condenser', { snd: 'metal' }), h = o.h || 2.8, r = 0.32;
      P.b(C, 0, 0, 0, 0.8, 0.12, 0.8, 'metal', 0x2a2a2c, [0.4, 0.12, 0.4]);
      for (let i = 0; i < 8; i++) disk(K, P, C, 0, 0.12 + i * (h - 0.12) / 8, 0, r, (h - 0.12) / 8 + 0.002, 'gold', i % 2 ? 0xb8653a : 0xa85a32);
      for (const y of [0.6, 1.6, 2.4]) disk(K, P, C, 0, y, 0, r + 0.03, 0.06, 'metal', 0x3a3a3c);   // たが
    },
    // 原酒の 金庫(ガラスの箱・真ちゅうの わく・中に びん)。当たると ガラスが 割れる
    bar_spiritSafe(K, P) {
      const S = K.body('bar_safestand', { snd: 'wood' }); P.b(S, 0, 0, 0, 1.0, 0.9, 0.5, 'wood', 0x3a2214, [0.25, 0.3, 0.25]);
      const F = K.body('bar_safeframe', { snd: 'gold_clang' });
      P.b(F, 0, 0.9, 0, 1.0, 0.06, 0.5, 'gold', 0xc49636, [0.25, 0.06, 0.25]); P.b(F, 0, 1.56, 0, 1.0, 0.08, 0.5, 'gold', 0xc49636, [0.25, 0.08, 0.25]);
      for (const [x, z] of [[-0.47, -0.22], [0.47, -0.22], [-0.47, 0.22], [0.47, 0.22]]) P.b(F, x, 0.96, z, 0.05, 0.6, 0.05, 'gold', 0xc49636, [0.05, 0.3, 0.05]);
      const G = K.body('bar_safeglass', { shatter: true, stick: true, once: 'glass_fine' }); P.b(G, 0, 0.96, 0.22, 0.9, 0.6, 0.012, 'glass', 0xf0e8d0, [0.1, 0.1, 0.012]); P.b(G, 0, 0.96, -0.22, 0.9, 0.6, 0.012, 'glass', 0xf0e8d0, [0.15, 0.15, 0.012]);
      for (let i = 0; i < 3; i++) { const B = K.body('bar_bottle', { snd: 'bottle_break' }); P.b(B, -0.28 + i * 0.28, 0.96, 0, 0.12, 0.34, 0.12, 'bottle', [0xe8d8a8, 0xc07a20, 0xd8e8e0][i], 1); }
    },
    // 麦の ふくろの山(布)
    bar_sacks(K, P) {
      for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - k; i++) { const S = K.body('bar_sack', { snd: 'soft' }); P.b(S, -0.5 + i * 0.5 + k * 0.25, k * 0.3, 0, 0.48, 0.3, 0.7, 'fabric', (i + k) % 2 ? 0xc8b088 : 0xb8a078, [0.24, 0.3, 0.35]); }
    },
    // ---- 採点8回目: ビリヤード場・蒸留所の 小物 ----
    // 天井の 大きな ファン(はりから 下がる・木の羽根4枚・まん中に 明かり)
    bar_fan(K, P, o) {
      const F = K.body('bar_fan', { stick: true, lamp: true, snd: 'metal', landSnd: 'metal' }), top = o.top || 3.0, y = top - 0.55;
      P.b(F, 0, y + 0.2, 0, 0.04, 0.37, 0.04, 'metal', 0x2a2420, [0.04, 0.37, 0.04]);
      P.b(F, 0, y + 0.08, 0, 0.26, 0.14, 0.26, 'gold', 0xb08a3a, [0.26, 0.14, 0.26]);
      P.b(F, 0, y, 0, 0.18, 0.08, 0.18, 'lamp', 0xffe0a8, 1);
      for (const [dx, dz, w, d] of [[0.5, 0.06, 0.78, 0.15], [-0.5, -0.06, 0.78, 0.15], [-0.06, 0.5, 0.15, 0.78], [0.06, -0.5, 0.15, 0.78]]) P.b(F, dx, y + 0.12, dz, w, 0.025, d, 'wood', 0x6a3e22, [w > 0.5 ? 0.26 : w, 0.025, d > 0.5 ? 0.26 : d]);
    },
    // 壁の 丸い時計(金の ふち・白い 文字盤・針)
    bar_clock(K, P, o) {
      const C = K.body('bar_clock', { stick: true, snd: 'glass_small' }), y = o.cy || 2.45;
      discV(K, P, C, 0, y, 0.0, 0.26, 0.07, 'gold', 0xc49636);
      discV(K, P, C, 0, y, 0.045, 0.21, 0.02, 'paint', 0xf0e8d8);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; P.b(C, Math.cos(a) * 0.17, y + Math.sin(a) * 0.17 - 0.01, 0.06, 0.02, 0.02, 0.008, 'paint', 0x1a1a1a, 1); }
      P.b(C, 0, y, 0.062, 0.016, 0.13, 0.008, 'metal', 0x1a1a1a, 1); P.b(C, 0, y - 0.01, 0.065, 0.1, 0.016, 0.008, 'metal', 0x1a1a1a, 1);
    },
    // 光る 丸い看板(黒い玉の まわりを 青い ネオンの輪)
    bar_neonRing(K, P, o) {
      const N = K.body('bar_neonring', { stick: true, snd: 'neon' }), y = o.cy || 2.45;
      P.b(N, 0, y - 0.32, 0, 0.7, 0.64, 0.06, 'plastic', 0x101014, [0.35, 0.32, 0.06]);
      for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; P.b(N, Math.cos(a) * 0.27, y + Math.sin(a) * 0.27 - 0.025, 0.03, 0.08, 0.05, 0.03, 'neon', 0x4ad0ff, 1); }
      discV(K, P, N, 0, y, 0.03, 0.16, 0.03, 'plastic', 0x1a1a1a);
      discV(K, P, N, 0, y + 0.03, 0.05, 0.07, 0.02, 'neon', 0xf4f0e8);
    },
    // 小さい 丸テーブル(グラスと びん・ろうそく)
    bar_sideTable(K, P) {
      const T = K.body('bar_sidetable', { snd: 'wood' });
      P.b(T, 0, 0, 0, 0.36, 0.04, 0.36, 'metal', 0x1a1a1c, [0.18, 0.04, 0.18]);
      P.b(T, 0, 0.04, 0, 0.06, 0.56, 0.06, 'metal', 0x2a2a2c, [0.06, 0.28, 0.06]);
      disk(K, P, T, 0, 0.6, 0, 0.3, 0.04, 'wood', 0x5a3220);
      rockGlass(K, P, -0.1, 0.64, 0.08, true); wineGlass(K, P, 0.1, 0.64, -0.08); bottle(K, P, 0.08, 0.64, 0.12, 0.9);
      const C = K.body('bar_candle', { lamp: true }); P.b(C, -0.1, 0.64, -0.12, 0.06, 0.07, 0.06, 'lamp', 0xffb060, 1);
    },
    // 玉の 台車(黒い鉄の わく・2段に 色の玉)
    bar_ballCart(K, P) {
      const C = K.body('bar_ballcart', { snd: 'metal' });
      for (const y of [0.12, 0.5]) P.b(C, 0, y, 0, 0.7, 0.03, 0.4, 'wood', 0x4a2a18, [0.35, 0.03, 0.4]);
      for (const [x, z] of [[-0.33, -0.18], [0.33, -0.18], [-0.33, 0.18], [0.33, 0.18]]) { P.b(C, x, 0.05, z, 0.03, 0.5, 0.03, 'metal', 0x1a1a1c, [0.03, 0.25, 0.03]); P.b(C, x, 0, z, 0.06, 0.06, 0.06, 'rubber', 0x0a0a0a, 1); }
      const cs = [0xf0d030, 0x2a4ac0, 0xd0302a, 0x6a2a8a, 0xf07a20, 0x2a8a4a, 0x8a1e1e, 0x1a1a1a, 0xf6f4ee];
      for (const y of [0.15, 0.53]) for (let i = 0; i < 8; i++) { const B = K.body('bar_ball', { snd: 'plastic' }); P.b(B, -0.24 + (i % 4) * 0.16, y, i < 4 ? -0.08 : 0.08, 0.1, 0.1, 0.1, 'plastic', cs[(i + (y > 0.3 ? 4 : 0)) % 9], 1); }
    },
    // 天井に 沿う 銅の 管(はりから つるす)
    bar_pipes(K, P, o) {
      const T = K.body('bar_pipes', { stick: true, snd: 'metal' }), L = o.len || 5, top = o.top || 3.6;
      for (const [x, c] of [[0, 0xc87a44], [0.2, 0xb8653a]]) P.b(T, x, top - 0.32 - (x ? 0.06 : 0), 0, 0.12, 0.12, L, 'gold', c, [0.12, 0.12, 0.6]);
      for (let z = -L / 2 + 0.4; z < L / 2; z += 1.2) { P.b(T, 0.1, top - 0.36, z, 0.36, 0.03, 0.06, 'metal', 0x2a2420, 1); P.b(T, 0.1, top - 0.34, z, 0.03, 0.36, 0.03, 'metal', 0x2a2420, 1); }
    },
    // 壁の 計器の 板(丸い メーター3つ・赤い バルブ)
    bar_gauges(K, P, o) {
      const G = K.body('bar_gauges', { stick: true, snd: 'metal' }), y = o.cy || 1.3;
      P.b(G, 0, y - 0.35, 0, 1.1, 0.7, 0.05, 'metal', 0x3a3a3c, [0.37, 0.35, 0.05]);
      for (let i = 0; i < 3; i++) { discV(K, P, G, -0.34 + i * 0.34, y + 0.1, 0.04, 0.12, 0.04, 'chrome', 0xc8ccd0); discV(K, P, G, -0.34 + i * 0.34, y + 0.1, 0.065, 0.09, 0.012, 'paint', 0xf0ece0); P.b(G, -0.34 + i * 0.34 + 0.02, y + 0.1, 0.075, 0.07, 0.012, 0.006, 'paint', 0xc0302a, 1); }
      for (let i = 0; i < 2; i++) { P.b(G, -0.17 + i * 0.34, y - 0.24, 0.05, 0.05, 0.12, 0.06, 'gold', 0xb8653a, 1); discV(K, P, G, -0.17 + i * 0.34, y - 0.18, 0.09, 0.08, 0.025, 'metal', 0xc0302a); }
    },
    // びん詰めの 机(できたての びんが ずらり・じょうご)
    bar_bottling(K, P) {
      const T = K.body('bar_bottling', { snd: 'wood' });
      P.b(T, 0, 0.8, 0, 1.5, 0.06, 0.6, 'wood', 0x6a4426, [0.375, 0.06, 0.3]);
      for (const [x, z] of [[-0.7, -0.25], [0.7, -0.25], [-0.7, 0.25], [0.7, 0.25]]) P.b(T, x, 0, z, 0.07, 0.8, 0.07, 'wood', 0x4a2e18, [0.07, 0.27, 0.07]);
      P.b(T, 0, 0.15, 0, 1.4, 0.03, 0.5, 'wood', 0x5a3a20, [0.35, 0.03, 0.25]);
      for (let i = 0; i < 10; i++) bottle(K, P, -0.6 + (i % 5) * 0.3, 0.86, i < 5 ? -0.12 : 0.12, 0.95);
      const F = K.body('bar_funnel', { snd: 'metal' }); P.b(F, 0.55, 0.86, 0, 0.06, 0.12, 0.06, 'gold', 0xb8653a, 1); P.b(F, 0.55, 0.98, 0, 0.2, 0.1, 0.2, 'gold', 0xc87a44, 1);
      const S = K.body('bar_sackb', { snd: 'soft' }); P.b(S, -0.2, 0.18, 0, 0.5, 0.26, 0.4, 'fabric', 0xc8b088, [0.25, 0.26, 0.4]);
    },
    // 台の下の じゅうたん(赤と金の ふち)。数えない
    bar_rug(K, P, o) {
      const R = K.body('bar_rug', { cnt: false }), w = o.w || 3.4, d = o.d || 2.4;
      P.b(R, 0, 0, 0, w, 0.015, d, 'carpet', 0x6a1a1e, [0.4, 0.015, 0.4]);
      P.b(R, 0, 0.015, 0, w - 0.2, 0.004, d - 0.2, 'carpet', 0xb08a40, [0.42, 0.004, 0.4]);
      P.b(R, 0, 0.019, 0, w - 0.32, 0.004, d - 0.32, 'carpet', 0x7a2024, [0.42, 0.004, 0.4]);
    },
    // すき間を うめる 石の柱(数えない・動かない)
    bar_fill(K, P, o) { const F = K.body('bar_fill', { fixed: true, cnt: false }); P.b(F, 0, 0, 0, o.w, o.h, o.d, 'stone', 0x5a2c22, [o.w, o.h / 6, o.d]); },
  },
  areas: [
    // ---- エリア1: バー(カウンターと 酒びんの棚)----
    { time: 27,
      goal: { text: 'バーを こわせ', target: '酒びんの棚' },
      room: { x0: -3.2, x1: 3.2, zf: 0.25, zb: -8.2, h: 3.4, wall: 0x4a2226, wallMat: 'plaster', baseColor: 0x1a100c, skip: ['L'],
        floor: { mat: 'wood', colors: [0x3e2a1c, 0x4a3222, 0x35241a], tile: 0.6 },
        pillarX: [-1.15, 1.15], pillarZ: [-5.4, -7.75], pillarMat: 'stone', pillarColor: 0x5a2c22, pillarSize: 0.4,
        beamColor: 0x2e2018, ceilColor: 0x2a201a, ceilMat: 'wood', lamps: 'none' },
      items: [
        ['bar_soffit', 0, 0, 0, { z0: -7.4, z1: -5.95, free: true }],
        ['bar_ceil', 0, 0, 0, { js: [-0.05, -1.55, -3.05, -4.55, -6.05, -7.55, -8.08], free: true }],
        // 奥の壁: 戸棚 → 酒びんの棚(左右は天井まで・まん中は鏡+ネオン)。柱の間に3つの区画
        ['bar_backCab', -2.275, -7.92, 0, { w: 1.85, free: true }],
        ['bar_backCab', 0, -7.92, 0, { w: 1.9, free: true }],
        ['bar_backCab', 2.275, -7.92, 0, { w: 1.85, free: true }],
        ['bar_shelves', -2.275, -8.05, 0, { w: 1.85, h: 2.32, n: 6, y0: 0.97 }],
        ['bar_shelves', 2.275, -8.05, 0, { w: 1.85, h: 2.32, n: 6, y0: 0.97 }],
        ['bar_shelves', 0, -8.05, 0, { w: 1.9, h: 1.62, n: 4, y0: 0.97, mirror: true, target: 0.45 }],
        ['bar_neon', 0, -8.19, 0, { y: 2.62, w: 1.86, h: 0.66 }],
        // 左の壁(酒蔵との間の壁): 寝かせた びんの棚 / 右の壁: ワインの冷蔵庫
        ['bar_backCab', -2.92, -6.75, 1, { w: 1.5, bare: true, free: true }],
        ['bar_wineRack', -3.04, -6.75, 1, { w: 1.43, h: 1.82, y: 0.97, free: true }],
        ['bar_cooler', 2.88, -6.4, 3, { free: true }], ['bar_cooler', 2.88, -7.15, 3, { free: true }],
        // カウンター(柱をはさんで2つ)と、天井からのランプ
        ['bar_counter', -2.275, -5.4, 0, { w: 1.85, free: true }], ['bar_counter', 0, -5.4, 0, { w: 1.9, tap: 0.42 }],
        ['bar_pendant', -2.2, -4.55, 0, { top: 3.3, len: 0.95, free: true }], ['bar_pendant', -1.1, -4.55, 0, { top: 3.3, len: 0.95 }],
        ['bar_pendant', 0, -4.55, 0, { top: 3.3, len: 0.95 }], ['bar_pendant', 1.1, -4.55, 0, { top: 3.3, len: 0.95 }],
        ['bar_pendant', -0.7, -3.05, 0, { top: 3.3, len: 0.8 }],
        ['bar_stool', -2.75, -4.55, 0, { free: true }], ['bar_stool', -2.15, -4.55, 0, { free: true }], ['bar_stool', -1.55, -4.55, 0],
        ['bar_stool', -0.62, -4.55, 0], ['bar_stool', 0, -4.55, 0], ['bar_stool', 0.62, -4.55, 0],
        // 手前: たる・丸テーブル・ソファ席
        ['bar_barrel', 0.95, -1.95, 0, { free: true }], ['bar_barrel', 0.95, -1.95, 0, { y: 0.82, free: true }],
        ['bar_hightable', -0.7, -2.35, 0], ['bar_stool', -1.3, -2.2, 1, { back: true, color: 0x2a2a2e, free: true }], ['bar_hightable', 0.25, -3.05, 0],
        ['bar_booth', 2.75, -3.3, 3, { w: 1.2, color: 0x2a3a30, free: true }],
      ] },
    // ---- エリア2: 酒蔵(左の壁の向こう。レンガの壁・石の床・大だる)----
    { time: 19, camera: { pos: [-2.3, 1.62, -3.6], look: [-11, 1.25, -3.6] }, moveTime: 1.8,
      spot: { pos: [-5.2, 2.5, -3.6], target: [-10.2, 0.9, -3.6], power: 70 },
      hint: '酒蔵だ! 大だるを こわせ',
      goal: { text: '酒蔵を こわせ', target: '大だる' },
      wall: { x: -3.35, z: -3.975, rot: 1, w: 8.45, h: 3.65, color: 0x4a2226 },
      room: { x0: -11.4, x1: -3.2, zf: 0.25, zb: -8.2, h: 3.2, wall: 0x6a3a2a, wallMat: 'stone', baseColor: 0x24160e, skip: ['R'], front: true,
        floor: { mat: 'stone', colors: [0x5a5048, 0x4e463e, 0x645a50], tile: 0.55 },
        pillarX: [-7.2], pillarZ: [-0.6, -7.3], pillarMat: 'stone', pillarColor: 0x7a4632, pillarSize: 0.5,
        beamColor: 0x2a1a10, ceilColor: 0x3a2618, ceilMat: 'wood', lamps: 'none' },
      items: [
        // つきあたり: 大だる(台の上)・上に木の札・左右に 寝かせた びんの棚
        ['bar_cradle', -10.3, -3.6, 0, { len: 1.7, r: 1.0, h: 0.4, free: true }],
        ['bar_cask', -10.3, -3.6, 0, { big: true, len: 1.7, r: 1.0, cy: 1.41, n: 9, target: 0.2 }],
        ['bar_plaque', -11.375, -3.6, 1, { y: 2.5, free: true }],
        ['bar_tub', -9.0, -3.6, 0, { free: true }],
        ['bar_backCab', -11.1, -5.6, 1, { w: 1.6, bare: true, free: true }], ['bar_wineRack', -11.22, -5.6, 1, { w: 1.56, h: 1.82, y: 0.97 }],
        ['bar_backCab', -11.1, -1.6, 1, { w: 1.6, bare: true, free: true }], ['bar_wineRack', -11.22, -1.6, 1, { w: 1.56, h: 1.82, y: 0.97 }],
        // 左右の 小だるの棚(2段)
        ['bar_caskRack', -8.6, -1.45, 0, { len: 2.4, n: 3 }], ['bar_caskRack', -8.6, -5.75, 0, { len: 2.4, n: 3, skip: [5] }],
        ['bar_caskRack', -5.2, -0.75, 0, { len: 2.4, n: 3, skip: [1], free: true }], ['bar_caskRack', -5.2, -6.45, 0, { len: 2.4, n: 3, free: true }],
        // まん中: 試飲の机 / 台車
        ['bar_tasting', -6.3, -3.6, 0, { w: 1.8 }],
        ['bar_handcart', -8.6, -2.65, 1, { free: true }],
        // 手前の 床: ワインの木箱と 立てた たる
        ['bar_crate', -4.3, -3.2, 1], ['bar_crate', -4.3, -3.95, 1, { c: 0x8a5e30 }], ['bar_crate', -4.3, -3.2, 1, { y: 0.34, c: 0x8a5e30 }],
        ['bar_barrel', -5.1, -2.85, 0], ['bar_barrel', -5.1, -4.4, 0], ['bar_barrel', -5.1, -4.4, 0, { y: 0.82 }],
        // つりランプ
        ['bar_lantern', -9.0, -2.2, 0, { top: 3.2, len: 0.85, free: true }], ['bar_lantern', -9.0, -5.0, 0, { top: 3.2, len: 0.85, free: true }],
        ['bar_lantern', -6.3, -2.1, 0, { top: 3.2, len: 0.8, free: true }], ['bar_lantern', -6.3, -5.1, 0, { top: 3.2, len: 0.8, free: true }],
      ] },
    // ---- エリア3: カラオケ個室(ふり返った うしろ)----
    { time: 21, camera: { pos: [0, 1.62, -1.5], look: [0, 1.3, 6] }, moveTime: 2.0,
      spot: { pos: [0, 2.7, 1.5], target: [0, 0.6, 4.6], power: 65 },
      hint: 'カラオケだ! 画面と 機械を こわせ',
      goal: { text: 'カラオケを こわせ', target: '画面と機械' },
      wall: { x: 0, z: 0.4, w: 6.4, h: 3.65, color: 0x2a1428 },
      room: { x0: -2.3, x1: 2.3, zf: 5.6, zb: 0.25, h: 3.0, wall: 0x241030, wallMat: 'plaster', baseColor: 0x0c0610, skip: ['B', 'R'], front: true,
        floor: { mat: 'carpet', colors: [0x2a1438, 0x1e1030, 0x34183e], tile: 0.5 },
        pillarX: [-2.0, 2.0], pillarZ: [5.25], pillarColor: 0x2a1438, pillarSize: 0.4,
        beamColor: 0x18101e, ceilColor: 0x140c1a, lamps: 'none' },
      items: [
        // 正面の壁: 大きな画面・下に 機械の棚・左右に スピーカー
        ['bar_kwall', 0, 5.6, 2, { w: 4.6, h: 3.0, free: true }],
        ['bar_kscreen', 0, 5.52, 2, { y: 1.05, target: 0.5 }],
        ['bar_krack', 0, 5.18, 2, { target: 0.5 }],
        ['bar_kspeaker', 1.45, 5.2, 2], ['bar_kspeaker', -1.45, 5.2, 2],
        // 左右の かべ: しまの 壁紙・光る線・ソファ
        ['bar_kwall', -2.3, 2.9, 1, { w: 5.3, h: 3.0, c1: 0x30124a, c2: 0x22103a, n1: 0x3fb8ff, n2: 0xff3fa0, free: true }],
        ['bar_kwall', 2.3, 2.9, 3, { w: 5.3, h: 3.0, c1: 0x30124a, c2: 0x22103a, n1: 0x3fb8ff, n2: 0xff3fa0, free: true }],
        ['bar_ksofa', -1.9, 3.5, 1, { w: 2.8 }],   // 採点10回目: 速い人で 4.2秒だったので 左のソファを 数える
        ['bar_ksofa', 1.9, 3.5, 3, { w: 2.8, color: 0x1a2a4a, c2: 0x243458, free: true }],
        ['bar_ktable', 0, 2.9, 0],
        ['bar_kpouf', -0.45, 1.75, 0, { c: 0xe83a8a }], ['bar_kpouf', 0.5, 1.6, 0, { c: 0x3ab0e8 }],
        ['bar_kphone', -2.26, 1.3, 1, { y: 1.3, free: true }],
        ['bar_kframe', -2.26, 4.6, 1, { y: 1.45, free: true }], ['bar_kframe', 2.26, 4.6, 3, { y: 1.45, pal: [0x3fb8ff, 0x101018, 0xff5a3a, 0xffd040] }],
        // 天井: ミラーボールと 色つきライト
        ['bar_kball', 0, 3.0, 0, { cy: 2.35, top: 3.0 }],
        ['bar_krail', 0, 4.4, 0, { w: 3.2, top: 3.0, free: true }],   // 細くて高い所の 手すりは 数えない
      ] },
    // ---- エリア4: ビリヤードとダーツ(カラオケの 右の壁の向こう)----
    { time: 30, camera: { pos: [1.7, 1.62, 3.05], look: [10.4, 1.3, 3.05] }, moveTime: 1.9,
      spot: { pos: [5.5, 2.8, 3.05], target: [8.5, 0.5, 3.05], power: 145 },
      hint: 'ビリヤード場だ! 台と ジュークボックスを こわせ',
      goal: { text: 'ビリヤード場を こわせ', target: 'ビリヤード台とジュークボックス' },
      wall: { x: 2.45, z: 2.925, rot: 1, w: 5.35, h: 3.25, color: 0x2a1428 },
      room: { x0: 2.6, x1: 10.4, zf: 5.6, zb: 0.55, h: 3.0, wall: 0x1e3a2e, wallMat: 'plaster', baseColor: 0x0e1a12, skip: ['L', 'B'], front: true,
        floor: { mat: 'wood', colors: [0x3a2618, 0x442e1e, 0x322016], tile: 0.6 },
        pillarX: [6.8], pillarZ: [0.95, 5.2], pillarMat: 'stone', pillarColor: 0x5a2c22, pillarSize: 0.4,
        beamColor: 0x2e2018, ceilColor: 0x1e1a16, ceilMat: 'wood', lamps: 'none' },
      items: [
        ['bar_poolTable', 5.9, 3.05, 0], ['bar_poolTable', 8.45, 3.05, 1, { target: 0.22 }],
        ['bar_poolLamp', 5.9, 3.05, 0, { top: 3.0, len: 0.62 }], ['bar_poolLamp', 8.45, 3.05, 1, { top: 3.0, len: 0.95 }],
        ['bar_jukebox', 10.05, 3.05, 3, { target: 0.25 }],
        ['bar_dart', 10.37, 1.55, 3], ['bar_dart', 10.37, 4.55, 3],
        ['bar_sign', 10.39, 3.05, 3, { sy: 1.95 }],
        ['bar_hightable', 7.6, 1.45, 0], ['bar_stool', 7.0, 1.4, 0, { free: true }], ['bar_stool', 8.15, 1.35, 0, { free: true }],
        ['bar_hightable', 7.6, 4.65, 0], ['bar_stool', 7.0, 4.75, 0, { free: true }], ['bar_stool', 8.15, 4.8, 0, { free: true }],
        ['bar_chalk', 9.3, 0.57, 0], ['bar_cueRack', 9.3, 5.59, 2, { free: true }],
        ['bar_barrel', 4.1, 1.0, 0, { free: true }], ['bar_barrel', 4.1, 5.1, 0, { free: true }],
        ['bar_fill', 3.05, 0.4, 0, { w: 0.9, h: 3.0, d: 0.3, free: true }],
        // 天井の ファン・壁の 時計と 丸い看板・奥の つりランプ・ダーツの下の 玉の台車と 小さい机
        ['bar_fan', 6.8, 3.05, 0, { top: 3.0 }], ['bar_rug', 5.75, 3.05, 0, { w: 3.0, d: 2.3 }],
        ['bar_clock', 10.38, 1.55, 3, { cy: 2.4 }], ['bar_neonRing', 10.38, 4.55, 3, { cy: 2.42 }],
        ['bar_lantern', 9.35, 1.95, 0, { top: 3.0, len: 0.55 }], ['bar_lantern', 9.35, 4.15, 0, { top: 3.0, len: 0.55 }],
        ['bar_ballCart', 9.85, 1.75, 3], ['bar_sideTable', 9.85, 4.4, 0],
      ] },
    // ---- エリア5: 蒸留所(ふり返った うしろ・さいご)----
    { time: 27, camera: { pos: [6.75, 1.62, 0.62], look: [6.75, 1.4, -8.2] }, moveTime: 2.0,
      spot: { pos: [6.75, 3.3, -2.5], target: [6.5, 0.5, -5.5], power: 120 },
      hint: '蒸留所だ! 銅の 大がまを こわせ',
      goal: { text: '蒸留所を こわせ', target: '銅の大がま' },
      wall: { x: 6.6, z: 0.4, w: 6.8, h: 3.85, color: 0x1e3a2e },
      room: { x0: 3.5, x1: 10.0, zf: 0.25, zb: -8.2, h: 3.6, wall: 0x7a4632, wallMat: 'stone', baseColor: 0x24160e, skip: ['L'],
        floor: { mat: 'stone', colors: [0x5a5048, 0x4e463e, 0x645a50], tile: 0.55 },
        pillarX: [4.6, 8.9], pillarZ: [-0.6, -7.6], pillarMat: 'stone', pillarColor: 0x7a4632, pillarSize: 0.5,
        beamColor: 0x2a1a10, ceilColor: 0x3a2618, ceilMat: 'wood', lampX: [5.3, 8.2], lampZ: [-2.2, -5.2], lampColor: 0xffd8a0 },
      items: [
        ['bar_still', 6.0, -6.2, 0, { target: 0.3, arm: 1.6 }], ['bar_condenser', 7.8, -6.2, 0, { h: 3.0 }],   // 採点10回目: 右はしで 半分 切れていたので 内へ
        ['bar_still', 8.2, -3.4, 2, { s: 0.7, arm: 1.2 }],
        ['bar_spiritSafe', 5.2, -3.2, 1, { target: 0.4 }],
        ['bar_caskRack', 4.05, -5.0, 1, { len: 2.4, n: 3 }], ['bar_caskRack', 9.45, -0.9, 1, { len: 1.6, n: 2, free: true }],
        ['bar_barrel', 5.3, -1.0, 0], ['bar_barrel', 5.3, -1.0, 0, { y: 0.82 }], ['bar_barrel', 6.1, -0.7, 0],
        ['bar_sacks', 8.0, -1.0, 0], ['bar_crate', 9.3, -4.9, 1], ['bar_crate', 9.3, -4.9, 1, { y: 0.34, c: 0x8a5e30 }],
        // 天井の 銅の管・壁の 計器・つりランプ・びん詰めの 机・おけ・台車
        ['bar_pipes', 4.3, -3.6, 0, { len: 6.6, top: 3.6, free: true }],
        ['bar_gauges', 7.2, -8.17, 0, { cy: 1.45 }], ['bar_plaque', 6.0, -8.17, 0, { y: 2.55, free: true }],
        ['bar_lantern', 6.75, -1.9, 0, { top: 3.6, len: 0.75, free: true }], ['bar_lantern', 6.75, -4.6, 0, { top: 3.6, len: 0.75, free: true }],   // 小さくて 当てにくいので 数えない
        ['bar_bottling', 9.45, -2.6, 3], ['bar_tub', 7.15, -5.0, 0], ['bar_handcart', 4.2, -2.3, 1],
      ] },
  ],
};
