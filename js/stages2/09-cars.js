// 9面「高級車のショールーム」(v2)。夕方の大きなガラス窓・つやのある大理石の床・オリジナルの形の高級スポーツカー4台。
//   少し高い所から見下ろす: 手前に赤いクーペ(正面を こちらに・右の横腹が見える)→ まん中の回転台に黄色いウェッジ(横向き)
//   → 奥の 2階の台に 白と黒の2台(正面を こちらに)→ いちばん奥に 夕焼けの光る壁
//   車は実在の車種に似せない。物の名前は cr_ で始める
//   車体の作り: 細かい升目ではなく、うすく長い板(高さ 7cm)を 下から少しずつ ずらして重ねる(等高線の模型のように)。
//     1枚1枚が長く大きいので、つやのある1枚の車体に見える。板は大きく切るので 1発で ごっそり欠ける。
//     窓は 前・左・右・後ろが 別々に 一度に割れる。割れると 中の座席が見え、支えを失った屋根が 中へ落ちる。
const lerp = (pts, t) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, ya] = pts[i - 1], [b, yb] = pts[i]; return ya + (yb - ya) * (t - a) / (b - a); }
  return pts[pts.length - 1][1];
};
// 車の形(t = 0 が後ろ、1 が前。数字は 高さ m)
//   hood: 車体の上の線(ボンネット・トランク)/ roof: 屋根の線 / fo, ro: 前・後ろのはみ出し(車軸まで)
//   cpil: ここより後ろの 横の窓は 車体の色(太い後ろの柱)/ intake: 後ろのタイヤの前に 黒い空気の取り入れ口 / wing: 後ろの羽
const STYLE = {
  // ボンネットと トランクは ほぼ平ら(大きな1枚に見せる)。前と後ろの はしだけ 板を少しずつ ずらして 丸く下げる
  gt: { hood: [[0, 0.5], [0.02, 0.62], [0.05, 0.71], [0.09, 0.77], [0.14, 0.8], [0.86, 0.8], [0.91, 0.76], [0.95, 0.69], [0.98, 0.6], [1, 0.48]],
    roof: [[0.14, 0.8], [0.22, 0.93], [0.31, 1.06], [0.4, 1.14], [0.5, 1.15], [0.57, 1.07], [0.66, 0.8]],
    cpil: 0.29, fo: 0.98, ro: 0.86, clear: 0.12, wing: false, fender: [[0.55, 0.42], [0.48, 0.48]] },
  // くさび形: 前へ向かって まっすぐ低くなる。後ろは 高く平ら
  wedge: { hood: [[0, 0.56], [0.03, 0.68], [0.07, 0.76], [0.12, 0.8], [0.5, 0.8], [0.6, 0.73], [0.8, 0.63], [0.95, 0.54], [1, 0.42]],
    roof: [[0.18, 0.8], [0.27, 0.96], [0.35, 1.06], [0.45, 1.08], [0.51, 1.01], [0.6, 0.79]],
    cpil: 0.3, fo: 1.0, ro: 0.92, clear: 0.1, wing: true, intake: true, fender: [[0.45], [0.6, 0.42]] },
};
const DARK = 0x0d0e10, CHROME = 0xd8dce2;
const BODY = 'ceramic';   // 車体の板: つやのある 陶器の材料(色がそのまま出る・1〜2発で割れる)。音は 車の つぶれる音を重ねる
const TH = 0.07;          // 板1枚の高さ
const SW = 0.3;           // 横の板(ドア・フェンダー)のはば

// 丸い板(八角形に近い形)を 横向き(y-z の面)に置く。x0〜x1 の厚み
function disc(P, B, x0, x1, yc, zc, r, mat, col) {
  const q = r * 0.72, t = r - q, w = x1 - x0, xc = (x0 + x1) / 2;
  P.b(B, xc, yc - q, zc, w, q * 2, q * 2, mat, col, [w, q, q]);
  for (const s of [-1, 1]) {
    P.b(B, xc, yc - r * 0.55, zc + s * (q + t / 2), w, r * 1.1, t, mat, col, [w, r * 1.1, t]);
    P.b(B, xc, s > 0 ? yc + q : yc - r, zc, w, t, r * 1.1, mat, col, [w, t, r * 1.1]);
  }
}
// タイヤ1本: 太い黒いゴム + 銀の円盤のホイール(2段・まん中も銀)。sx = 外側の向き
function wheel(K, P, xc, az, sx, R, rim) {
  const T = K.body('cr_tire', { snd: 'car_crush' }), hw = 0.13, xo = xc + sx * hw;
  disc(P, T, xc - hw, xc + hw, R, az, R, 'rubber', 0x141416);
  // ホイール(タイヤの外の面に 貼りつける・少しだけ 出す)
  const a = sx > 0 ? xo - 0.012 : xo - 0.018, b = sx > 0 ? xo + 0.018 : xo + 0.012;
  disc(P, T, a, b, R, az, R * 0.66, 'paint', rim);
  const a2 = sx > 0 ? b - 0.012 : a - 0.012, b2 = sx > 0 ? b + 0.012 : a + 0.012;
  disc(P, T, a2, b2, R, az, R * 0.3, 'paint', 0xd6dae0);
}

// 車1台。正面が +z。o: { L, W, style, color, roof(屋根の色), glass, rim, leather, wingColor }
function car(K, P, o) {
  const S = STYLE[o.style || 'gt'], L = o.L || 4.6, W = o.W || 2.0, col = o.color, roofCol = o.roof || col;
  const R = 0.34, yb = S.clear, Z = (t) => -L / 2 + t * L, T = (z) => (z + L / 2) / L;
  const zf = L / 2 - S.fo, zr = -L / 2 + S.ro, ra = R + 0.07;
  const rf = S.roof[0][0], rb = S.roof[S.roof.length - 1][0];
  const top = (t) => Math.max(lerp(S.hood, t), t >= rf && t <= rb ? lerp(S.roof, t) : 0);
  const C = K.body('cr_car', { once: 'car_alarm', snd: 'car_crush' });
  const RF = K.body('cr_roof', { snd: 'car_crush' });
  const GL = { f: K.body('cr_windshield', { shatter: true, snd: 'glass_big' }), b: K.body('cr_rearglass', { shatter: true, snd: 'glass_big' }),
    l: K.body('cr_sideglass', { shatter: true, snd: 'glass_big' }), r: K.body('cr_sideglass', { shatter: true, snd: 'glass_big' }) };
  const tint = o.glass || 0x16202a;
  // 1) 板の一覧を作る(高さごとに: どこからどこまで・車体か窓か)
  const NS = 400, layers = [];
  for (let y = yb; ; y += TH) {
    const ym = y + TH / 2; let segs = [], cur = null;
    for (let i = 0; i <= NS; i++) {
      const t = i / NS, on = top(t) >= ym, kind = lerp(S.hood, t) >= ym ? 'B' : 'G';
      if (on && cur && cur.k === kind) cur.t1 = t;
      else if (on) { cur = { k: kind, t0: t, t1: t }; segs.push(cur); }
      else cur = null;
    }
    segs = segs.filter((s) => (s.t1 - s.t0) * L > 0.05);
    if (!segs.length) break;
    layers.push({ y, ym, segs, a: Z(segs[0].t0), b: Z(segs[segs.length - 1].t1) });
  }
  const nL = layers.length;
  // 車体のはば(上ほど 細く・丸く)と 窓のはば(上ほど 内へ)
  const wAt = (ym) => W - Math.max(0, ym - 0.6) * 1.4 - (ym < yb + TH ? 0.08 : 0);
  const gw0 = layers.find((l) => l.segs.some((s) => s.k === 'G'));
  const yBelt = gw0 ? gw0.y : 0.85, wgAt = (ym) => W - 0.5 - (ym - yBelt) * 0.95;
  // 中の部屋(座席のある所): いちばん下の窓の板の 前後から 少し内側
  const gs = gw0 ? gw0.segs.filter((s) => s.k === 'G') : [];
  const zc0 = gs.length ? Z(gs[0].t0) + 0.28 : 0, zc1 = gs.length ? Z(gs[gs.length - 1].t1) - 0.3 : 0, floorY = yb + TH * 4;
  // 2) 足(車軸の所の 黒い台。タイヤの内側で 床まで)
  for (const az of [zf, zr]) P.b(C, 0, 0, az, W - 0.8, yb, 0.4, 'metal', DARK, [(W - 0.8) / 2, yb, 0.4]);
  // 3) 車体の板
  const ce = 0.13;   // 角を丸く: 横の板は 前後の はしから 少し内側で止める
  layers.forEach((Ly, k) => {
    const { y, ym } = Ly, w = wAt(ym), wi = w - 2 * SW, dark = k === 0;
    const colB = dark ? DARK : col, matB = dark ? 'plastic' : BODY;
    for (let si = 0; si < Ly.segs.length; si++) {
      const sg = Ly.segs[si]; if (sg.k !== 'B') continue;
      let z0 = Z(sg.t0), z1 = Z(sg.t1);
      if (k === 0) { z0 += 0.06; z1 -= 0.06; }
      // 板は 大きく切る(升目の線が 目立たないように: 横は 半分ずつ、前後は 約0.9m)
      const cuts = [];
      for (const az of [zf, zr]) {
        const dy = ym - R; if (dy > ra) continue;
        const hl = dy < 0 ? ra : Math.sqrt(ra * ra - dy * dy); cuts.push([az - hl, az + hl]);
      }
      const hollow = ym > floorY && zc1 > zc0 && z0 < zc0 && z1 > zc1;
      const air = S.intake && ym > 0.36 && ym < 0.64 && !dark;
      const isFirst = si === 0 || Ly.segs[si - 1].k !== 'B', isLast = si === Ly.segs.length - 1 || Ly.segs[si + 1].k !== 'B';
      if (!cuts.length && !hollow && !air) {   // 上の方の板: はば いっぱいの 1枚(前後の はしだけ 少し細く)
        const e0 = isFirst ? ce : 0, e1 = isLast ? ce : 0;
        if (z1 - z0 > e0 + e1 + 0.1) {
          P.b(C, 0, y, (z0 + e0 + z1 - e1) / 2, w, TH, z1 - e1 - z0 - e0, matB, colB, [w / 2, TH, 1.6]);
          if (e0) P.b(C, 0, y, z0 + e0 / 2, wi, TH, e0, matB, colB, [wi / 2, TH, e0]);
          if (e1) P.b(C, 0, y, z1 - e1 / 2, wi, TH, e1, matB, colB, [wi / 2, TH, e1]);
        } else P.b(C, 0, y, (z0 + z1) / 2, wi, TH, z1 - z0, matB, colB, [wi / 2, TH, 0.9]);
        continue;
      }
      // 下の方の板: まん中の板 + 横の板(タイヤの所は 丸くあける・座席の所は まん中を くりぬく)
      const parts = hollow ? [[z0, zc0], [zc1, z1]] : [[z0, z1]];
      for (const [a, b] of parts) if (b - a > 0.04) P.b(C, 0, y, (a + b) / 2, wi, TH, b - a, matB, colB, [wi / 2, TH, 0.9]);
      let pieces = [[z0 + (isFirst ? ce : 0), z1 - (isLast ? ce : 0)]];
      for (const [c0, c1] of cuts) pieces = pieces.flatMap(([a, b]) => (c1 <= a || c0 >= b) ? [[a, b]] : [[a, c0], [c1, b]].filter(([p, q]) => q - p > 0.05));
      for (const [a, b] of pieces) for (const sx of [-1, 1]) {
        const xc = sx * (w / 2 - SW / 2);
        if (air) {   // 後ろのタイヤの前を 黒く(空気の取り入れ口)
          const i0 = zr + ra + 0.1, i1 = zr + ra + 0.75;
          const seg = [[a, Math.min(b, i0), colB, matB], [Math.max(a, i0), Math.min(b, i1), DARK, 'plastic'], [Math.max(a, i1), b, colB, matB]];
          for (const [p, q, cc, mm] of seg) if (q - p > 0.04) P.b(C, xc, y, (p + q) / 2, SW, TH, q - p, mm, cc, [SW, TH, 0.9]);
        } else P.b(C, xc, y, (a + b) / 2, SW, TH, b - a, matB, colB, [SW, TH, 0.9]);
      }
      // 角を丸くした所の 内側(まん中の板のはば だけ 前後へ出る)は まん中の板が 受け持つ
    }
  });
  // 4) 窓(4枚のガラスの殻)と 屋根
  const glassL = layers.map((l) => l.segs.filter((s) => s.k === 'G').map((s) => [Z(s.t0), Z(s.t1)])).map((g) => g.length ? [g[0][0], g[g.length - 1][1]] : null);
  let lastG = -1; glassL.forEach((g, k) => { if (g) lastG = k; });
  for (let k = 0; k < nL; k++) {
    const g = glassL[k]; if (!g) continue;
    const Ly = layers[k], { y, ym } = Ly, wg = wgAt(ym), [a, b] = g;
    if (k === lastG) {   // 屋根(いちばん上の板)
      P.b(RF, 0, y, (a + b) / 2, wg, TH, b - a, 'paint', roofCol, [wg / 2, TH, 0.7]);
      continue;
    }
    const up = glassL[k + 1] || [a + 0.3, b - 0.3];
    const df = Math.max(0.14, b - up[1] + 0.09), dbk = Math.max(0.14, up[0] - a + 0.09);
    const dF = k === 0 || !glassL[k - 1] ? Math.max(df, 0.36) : df, dB = k === 0 || !glassL[k - 1] ? Math.max(dbk, 0.36) : dbk;
    // 前のガラス(はば いっぱい)・後ろのガラス(はば いっぱい)
    const bodyFront = Ly.segs.some((s) => s.k === 'B' && Z(s.t0) >= b - 0.02), bodyBack = Ly.segs.some((s) => s.k === 'B' && Z(s.t1) <= a + 0.02);
    P.b(GL.f, 0, y, b - dF / 2, wg, TH, dF, 'paint', tint, [wg / 2, TH, dF]);
    P.b(GL.b, 0, y, a + dB / 2, wg, TH, dB, 'paint', tint, [wg / 2, TH, dB]);
    // 横: 後ろの柱(車体の色)+ 横のガラス
    const zp = Z(S.cpil);
    for (const sx of [-1, 1]) {
      const xc = sx * (wg / 2 - 0.03), s0 = a + dB, s1 = b - dF;
      if (s1 - s0 < 0.05) continue;
      if (zp > s0 + 0.05) P.b(RF, xc, y, (s0 + Math.min(zp, s1)) / 2, 0.06, TH, Math.min(zp, s1) - s0, 'paint', roofCol, [0.06, TH, 0.8]);
      if (s1 > Math.max(zp, s0) + 0.05) { const q0 = Math.max(zp, s0); P.b(sx < 0 ? GL.l : GL.r, xc, y, (q0 + s1) / 2, 0.06, TH, s1 - q0, 'paint', tint, [0.06, TH, 0.8]); }
    }
    void bodyFront; void bodyBack;
  }
  // 5) 中: 床の黒いじゅうたん・2つの座席・ダッシュボード・ハンドル(窓が割れると見える)
  if (zc1 > zc0) {
    const IN = K.body('cr_seat', { snd: 'soft' }), lth = o.leather || 0x6a3a22, wi = wAt(floorY + 0.1) - 2 * SW;
    for (const sx of [-1, 1]) {
      const xs = sx * wi * 0.24, zs = zc0 + (zc1 - zc0) * 0.38;
      P.b(IN, xs, floorY, zs, 0.44, 0.14, 0.48, 'fabric', lth, [0.22, 0.14, 0.24]);
      P.b(IN, xs, floorY, zs - 0.3, 0.44, 0.5, 0.12, 'fabric', lth, [0.22, 0.25, 0.12]);
      P.b(IN, xs, floorY + 0.5, zs - 0.3, 0.26, 0.14, 0.1, 'fabric', lth, 1);
    }
    const zd = zc1 - 0.12, hd = Math.max(0.1, yBelt - floorY - 0.04);
    P.b(IN, 0, floorY, zd, wi - 0.04, hd, 0.22, 'plastic', 0x1a1b1e, [wi / 3, hd, 0.22]);
    P.b(IN, -wi * 0.24, floorY + hd - 0.2, zd - 0.13, 0.3, 0.2, 0.04, 'plastic', 0x2a2b2e, 1);   // ハンドル
  }
  // 6) 前: 細くするどいライト(左右 別々に一度に割れる)・光る線・黒いグリル / 後ろ: 横いっぱいの赤いライト
  const yN = yb + TH;   // グリルの高さ
  const front = (k) => layers[k] ? Math.max(...layers[k].segs.filter((s) => s.k === 'B').map((s) => Z(s.t1))) : 0;
  const back = (k) => layers[k] ? Math.min(...layers[k].segs.filter((s) => s.k === 'B').map((s) => Z(s.t0))) : 0;
  const kh = layers.findIndex((l) => l.segs.length && l.b < L / 2 - 0.15) - 1;   // ライトの高さ(前の はしが 下がりはじめる 少し下)
  const kL = Math.max(2, Math.min(nL - 3, kh > 0 ? kh : 4));
  for (const sx of [-1, 1]) {
    const HL = K.body('cr_headlight', { shatter: true, stick: true, snd: 'glass_small' });
    for (const [kk, inset, len] of [[kL, 0.2, 0.42], [kL - 1, 0.12, 0.34]]) {
      const wv = wAt(layers[kk].ym), fz = front(kk);
      P.b(HL, sx * (wv / 2 - inset - len / 2), layers[kk].y + 0.01, fz + 0.012, len, TH - 0.02, 0.025, 'lamp', 0xf4f8ff, 1);
    }
    const fz2 = front(kL - 2), wv2 = wAt(layers[kL - 2].ym);
    P.b(HL, sx * (wv2 / 2 - 0.2 - 0.17), layers[kL - 2].y + 0.025, fz2 + 0.012, 0.34, 0.02, 0.02, 'led', 0xffd27a, 1);
  }
  const F = K.body('cr_grille', { stick: true, snd: 'plastic' });
  for (const kk of [1, 2]) { const fz = front(kk); P.b(F, 0, layers[kk].y + 0.005, fz + 0.012, 0.9, TH - 0.01, 0.025, 'plastic', DARK, [0.45, TH, 0.025]); }
  P.b(F, 0, layers[2].y + TH * 0.45, front(2) + 0.03, 0.86, 0.012, 0.012, 'chrome', CHROME, [0.43, 0.012, 0.012]);
  const kt = Math.max(2, nL > 6 ? layers.findIndex((l) => l.a > -L / 2 + 0.1) - 1 : 4);
  const TL = K.body('cr_taillight', { shatter: true, stick: true, snd: 'glass_small' });
  { const kk = Math.max(2, kt), wv = wAt(layers[kk].ym), bz = back(kk); P.b(TL, 0, layers[kk].y + 0.015, bz - 0.012, wv - 0.3, TH - 0.03, 0.025, 'lamp', 0xff1a28, [(wv - 0.3) / 4, TH, 0.025]); }
  const EX = K.body('cr_exhaust', { stick: true, snd: 'metal' });
  for (const x of [-0.42, -0.28, 0.28, 0.42]) P.b(EX, x, layers[1].y + 0.01, back(1) - 0.03, 0.1, 0.06, 0.06, 'chrome', CHROME, 1);
  const topAt = (z) => { let h = yb; for (const l of layers) if (l.segs.some((s) => s.k === 'B' && Z(s.t0) <= z && Z(s.t1) >= z)) h = l.y + TH; return h; };
  // 7) タイヤ4本
  for (const az of [zf, zr]) for (const sx of [-1, 1]) wheel(K, P, sx * (W / 2 - 0.17), az, sx, R, o.rim || 0xbcc2ca);
  // フェンダーの ふくらみ(タイヤの上の 横の板を 1〜2枚 重ねる)
  if (S.fender) for (const [az, f] of [[zf, S.fender[0]], [zr, S.fender[1] || S.fender[0]]]) for (const sx of [-1, 1]) {
    const B = K.body('cr_fender', { snd: 'car_crush' }); let h = topAt(az);
    for (let i = 0; i < f.length; i++) {
      const len = f[i] * 2, wv = wAt(h - TH / 2) - 0.02, sw = SW - i * 0.07;
      P.b(B, sx * (wv / 2 - sw / 2 - i * 0.03), h, az, sw, TH * 0.8, len, BODY, col, [sw, TH, len / 2]); h += TH * 0.8;
    }
  }
  // 8) ミラー・取っ手・後ろの羽
  if (gs.length) {
    const zm = Z(gs[gs.length - 1].t1) - 0.12, ym = topAt(zm), wm = wAt(ym - TH / 2);
    for (const sx of [-1, 1]) {
      const M = K.body('cr_mirror', { snd: 'car_crush' });
      P.b(M, sx * (wm / 2 - 0.06), ym, zm, 0.08, 0.07, 0.1, 'plastic', DARK, 1);
      P.b(M, sx * (wm / 2 + 0.04), ym + 0.05, zm, 0.16, 0.09, 0.12, BODY, col, 1);
    }
    const kd = layers.findIndex((l) => l.ym > 0.62);
    const bs = kd > 0 ? layers[kd].segs.find((s) => s.k === 'B' && Z(s.t0) < zc0 + 0.2 && Z(s.t1) > zc0 + 0.6) : null, zh = zc0 + 0.4;
    if (bs) { const H = K.body('cr_handle', { stick: true }); for (const sx of [-1, 1]) P.b(H, sx * (wAt(layers[kd].ym) / 2 + 0.008), layers[kd].y + 0.02, zh, 0.016, 0.03, 0.2, 'chrome', CHROME, 1); }
  }
  if (S.wing) {
    const Wg = K.body('cr_wing', { snd: 'car_crush' }), zw = -L / 2 + 0.32, hw = topAt(zw);
    for (const sx of [-1, 1]) P.b(Wg, sx * 0.5, hw, zw, 0.06, 0.2, 0.12, 'plastic', DARK, 1);
    P.b(Wg, 0, hw + 0.2, zw, W - 0.3, 0.04, 0.3, 'paint', o.wingColor || DARK, [(W - 0.3) / 3, 0.04, 0.3]);
    for (const sx of [-1, 1]) P.b(Wg, sx * (W / 2 - 0.17), hw + 0.12, zw, 0.03, 0.12, 0.3, 'paint', o.wingColor || DARK, 1);
  }
  void T;
}

export default {
  id: 'v2-cars', no: 9,
  title: '高級車のショールーム', sub: 'ピカピカの 車を',
  color: '#6a2a2a', time: 60, hp: 1.45, backdrop: 'dusk',
  camera: { pos: [0.7, 2.6, 3.4], look: [-0.2, 0.6, -7.5], fov: 64 },
  light: { sky: '#ffe8d6', ground: '#5a4a44', skyPower: 0.8, sunPower: 0.6, sunColor: '#ffb070', sun: [-1, 0.45, -0.6], bg: '#2a1c22',
    points: [{ pos: [0, 3.4, -3.4], color: '#fff4e8', power: 11, distance: 8 }, { pos: [0, 3.1, -9.8], color: '#ffe8d4', power: 13, distance: 8 }] },
  spot: { pos: [0.6, 4.3, -3.0], target: [0, 0.4, -7.2], power: 90, angle: 0.95 },
  blast: 0.68,   // 1発で 車の板が ごっそり欠けるように 大きめ
  bgm: { tempo: 104, key: 'A', mood: 'elegant' },
  room: { x0: -2.75, x1: 2.75, zf: 0.9, zb: -15.2, h: 4.6, wall: 0xe8e6e2, baseColor: 0x3a3a3e,
    windowsL: [[-14.4, -11.0], [-10.3, -6.9], [-6.2, -2.8]], windowsR: [[-14.4, -11.0]], winY: [0.15, 4.0], glass: 0xd8e8f2,
    floor: { mat: 'marble', colors: [0xe2e2e4, 0xc9cace], tile: 1.0 },
    pillarX: [-2.45, 2.45], pillarZ: [-8.6, -13.6], pillarColor: 0xf0efec, pillarMat: 'plaster', pillarSize: 0.5,
    beamColor: 0xdedcd8, ceilColor: 0xf2f1ee, lampX: [-1.5, 1.5], lampZ: [-3.0, -5.6], lampColor: 0xfff8ec },
  props: {
    cr_car(K, P, o) { car(K, P, o); },
    // 展示台(黒い つやのある低い台・前のふちに 光る線)。手前の床を うめる
    cr_stage(K, P, o) {
      const B = K.body('cr_stage', { snd: 'ceramic_break' }), w = o.w, d = o.d, h = 0.15, c = 0.3;
      P.b(B, 0, 0, 0, w - 2 * c, h, d, 'ceramic', 0x17181b, [0.9, h, 0.85]);
      for (const s of [-1, 1]) P.b(B, s * (w / 2 - c / 2), 0, 0, c, h, d - 2 * c, 'ceramic', 0x17181b, [c, h, 0.85]);   // 角を落とす
      const L = K.body('cr_stageled', { stick: true });
      P.b(L, 0, 0.05, d / 2 + 0.012, w - 2 * c, 0.03, 0.025, 'led', 0xffe2b0, [0.6, 0.03, 0.025]);
      for (const s of [-1, 1]) P.b(L, s * (w / 2 + 0.012), 0.05, 0, 0.025, 0.03, d - 2 * c, 'led', 0xffe2b0, [0.025, 0.03, 0.6]);
    },
    // 回転台(黒い金属の円+光る縁)
    cr_turn(K, P, o) {
      const T = K.body('cr_turntable', { snd: 'metal' }), r = o.r || 2.0, c = 0.46, n = Math.ceil(r / c);
      for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
        const x = (i + 0.5) * c, z = (j + 0.5) * c, d = Math.hypot(x, z);
        if (d > r) continue;
        const edge = d > r - c * 0.75 && (i + j) % 2 === 0;
        if (edge) { P.b(T, x, 0, z, c, 0.1, c, 'metal', 0x2a2c30, [c, 0.1, c]); P.b(T, x, 0.1, z, c, 0.02, c, 'led', 0xffe2b0, [c, 0.02, c]); }
        else P.b(T, x, 0, z, c, 0.12, c, 'metal', (i + j) % 2 ? 0x2a2c30 : 0x34373c, [c, 0.12, c]);
      }
    },
    // 奥の 2階の台(白い柱3本の上に 黒い床・前は ガラスの手すり)。前の柱を壊すと 台ごと2台が 落ちる
    cr_gallery(K, P, o) {
      const w = o.w, d = o.d, y0 = o.y0, th = 0.3, cs = 0.46;
      // 柱: うしろに2本・前は まん中に太い1本(前の1本を壊すと 台ごと前へ落ちる)
      for (const [x, z, sz] of [[-w / 2 + 0.45, -d / 2 + 0.4, cs], [w / 2 - 0.45, -d / 2 + 0.4, cs], [0, d / 2 - 0.45, 0.72]]) {
        const C = K.body('pillar');   // 名前を pillar にすると 柱の割れる音。白い つやのある柱(こわれやすい)
        P.b(C, x, 0, z, sz, y0, sz, 'ceramic', 0xf2f1ee, [sz / 2, y0 / 4, sz / 2]);
        P.b(C, x, y0 - 0.08, z, sz + 0.08, 0.08, sz + 0.08, 'chrome', 0xd8dce2, [(sz + 0.08) / 2, 0.08, (sz + 0.08) / 2]);
        P.b(C, x, 0.5, z, sz + 0.02, 0.05, sz + 0.02, 'led', 0xffe2b0, [(sz + 0.02) / 2, 0.05, (sz + 0.02) / 2]);
      }
      const D = K.body('cr_deck', { landSnd: 'heavy_land' });
      P.b(D, 0, y0, 0, w, th, d, 'marble', 0x1c1c20, [w / 6, th, d / 7]);
      P.b(D, 0, y0 + th, 0, w, 0.03, d, 'marble', 0x2a2a30, [w / 6, 0.03, d / 7]);
      const L = K.body('cr_deckled', { stick: true });
      P.b(L, 0, y0 + 0.1, d / 2 + 0.015, w, 0.04, 0.03, 'led', 0xffe2b0, [w / 6, 0.04, 0.03]);
      // ガラスの手すり(3枚)+ 上の銀の棒
      const gy = y0 + th + 0.03, gh = 0.75, pw = w / 3;
      for (let i = 0; i < 3; i++) { const G = K.body('cr_rail', { shatter: true, stick: true, snd: 'glass_big' }); P.b(G, -w / 2 + (i + 0.5) * pw, gy, d / 2 - 0.05, pw - 0.04, gh, 0.03, 'glass', 0xd4eaf4, 9); }
      const R = K.body('cr_railtop', { stick: true });
      for (let i = 0; i <= 3; i++) P.b(R, -w / 2 + i * pw + (i === 0 ? 0.02 : i === 3 ? -0.02 : 0), gy, d / 2 - 0.05, 0.04, gh, 0.05, 'chrome', CHROME, [0.04, gh / 2, 0.05]);
      P.b(R, 0, gy + gh, d / 2 - 0.05, w, 0.04, 0.06, 'chrome', CHROME, [w / 6, 0.04, 0.06]);
    },
    // ホイールの見本(白い台の上に タイヤ1本を立てる・横から見える向き)
    cr_wheel(K, P, o) {
      const B = K.body('cr_wplinth'); P.b(B, 0, 0, 0, 0.5, 0.5, 0.9, 'marble', 0xf0f0ee, [0.25, 0.25, 0.3]);
      const T = K.body('cr_wheel', { snd: 'car_crush' }), c = 0.16, y0 = 0.5;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        if (Math.hypot(i, j) > 2.5) continue;
        const hub = Math.abs(i) <= 1 && Math.abs(j) <= 1;
        P.b(T, 0, y0 + (j + 2) * c, i * c, 0.28, c, c, hub ? 'paint' : 'rubber', hub ? (i === 0 && j === 0 ? 0xd4a640 : 0xdfe2e6) : 0x141416, 1);
      }
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.b(T, 0.155, y0 + (j + 2) * c, i * c, 0.03, 0.05, 0.05, 'gold', 0xd4a640, 1);   // ブレーキの金色
    },
    // 天井からつるした 照明のわく(白い枠+光る板)。rods の x に 棒
    cr_rig(K, P, o) {
      const R = K.body('cr_rig', { stick: true, lamp: true, landSnd: 'ceiling_fall' }), w = o.w, d = o.d, y0 = o.y0, m = 'metal', c = 0xe8e8ea;
      for (const z of [-d / 2 + 0.06, d / 2 - 0.06]) P.b(R, 0, y0, z, w, 0.16, 0.12, m, c, [0.4, 0.16, 0.12]);
      for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) P.b(R, x, y0, 0, 0.12, 0.16, d - 0.24, m, c, [0.12, 0.16, 0.4]);
      for (const x of [-w / 6, w / 6]) P.b(R, x, y0, 0, 0.1, 0.16, d - 0.24, m, c, [0.1, 0.16, 0.4]);
      const a = w / 6 - 0.05, e0 = w / 6 + 0.05, e1 = w / 2 - 0.12;
      for (const [x0, x1] of [[-a, a], [e0, e1], [-e1, -e0]]) {
        P.b(R, (x0 + x1) / 2, y0, 0, x1 - x0, 0.04, d - 0.24, m, 0xbfc2c6, [0.4, 0.04, 0.4]);
        P.b(R, (x0 + x1) / 2, y0 - 0.04, 0, x1 - x0 - 0.1, 0.04, d - 0.44, 'lamp', 0xfff6e6, [0.4, 0.04, 0.4]);
      }
      for (const x of o.rods) P.b(R, x, y0 + 0.04, o.rz || 0, 0.06, 4.5 - y0 - 0.04, 0.06, m, 0x9a9da2, [0.06, 0.25, 0.06]);   // まん中の板から 天井へ
    },
    // 奥の壁の 光る画面(夕焼けの色の帯)
    cr_led(K, P, o) {
      const S = K.body('cr_ledwall', { stick: true }), w = o.w, h = o.h, c = 0.34;
      const bands = [0x2a1840, 0x4a2458, 0x8a3a64, 0xd0644e, 0xf09a56, 0xf6c47a, 0xfbe0a8];
      const nx = Math.round(w / c), ny = Math.round(h / c);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) P.b(S, -w / 2 + (i + 0.5) * w / nx, j * h / ny, 0.02, w / nx - 0.015, h / ny - 0.015, 0.04, 'screen', bands[Math.min(6, Math.floor(j * 7 / ny))], 1);
    },
    // ロープの柵(銀の柱+黒いロープ)
    cr_rope(K, P, o) {
      const n = o.n || 3, sp = o.sp || 1.0, x0 = -(n - 1) * sp / 2;
      for (let i = 0; i < n; i++) {
        const S = K.body('cr_post', { snd: 'metal' }), x = x0 + i * sp;
        P.b(S, x, 0, 0, 0.26, 0.03, 0.26, 'chrome', 0xd0d3d8, [0.13, 0.03, 0.13]);
        P.b(S, x, 0.03, 0, 0.05, 0.88, 0.05, 'chrome', 0xd0d3d8, [0.05, 0.22, 0.05]);
        P.b(S, x, 0.91, 0, 0.08, 0.06, 0.08, 'gold', 0xd4a640, 1);
        if (i < n - 1) { const R = K.body('cr_rope', { stick: true, snd: 'soft' }); P.b(R, x + sp / 2, 0.8, 0, sp - 0.05, 0.05, 0.05, 'fabric', 0x7a1018, [sp / 3, 0.05, 0.05]); }
      }
    },
    // 植木ばち(葉は抽象的な緑の箱)
    cr_plant(K, P, o) {
      const B = K.body('cr_pot', { snd: 'ceramic_break' }); P.b(B, 0, 0, 0, 0.5, 0.55, 0.5, 'ceramic', 0x2a2a2e, [0.25, 0.275, 0.25]);
      const L = K.body('cr_leaves', { snd: 'soft' });
      for (const [x, y, z, s] of [[0, 0.55, 0, 0.3], [0, 0.85, 0, 0.42], [0.1, 1.27, 0.05, 0.32], [-0.08, 1.59, -0.04, 0.22]]) P.b(L, x, y, z, s, s, s, 'fabric', 0x2f6a3a, [s / 2, s / 2, s / 2]);
    },
  },
  items: [
    // 手前: 赤いグランドツアラー(正面をこちらに・少し左。右の横腹も見える)
    ['cr_stage', -0.35, -2.0, 0, { w: 3.4, d: 4.9 }],
    ['cr_car', -0.35, -2.1, 0, { y: 0.15, L: 4.6, W: 2.0, style: 'gt', color: 0xb3101c, roof: 0x141518, rim: 0xdfe3e8, cap: 0xd4a640, vis: 1 }],
    ['cr_wheel', 1.65, -4.0, 0], ['cr_rope', 1.75, -1.2, 1, { n: 3, sp: 1.1 }],
    // まん中: 回転台の 黄色いウェッジ(横向き・前が右)
    ['cr_turn', 0, -6.9, 0, { r: 2.3 }],
    ['cr_car', 0, -6.9, 1, { y: 0.12, L: 4.5, W: 1.98, style: 'wedge', color: 0xf2b60c, roof: 0x16171a, rim: 0xd8dce2, cap: 0xd4a640, vis: -1 }],
    ['cr_rig', 0, -6.9, 0, { w: 4.4, d: 2.4, y0: 3.4, rods: [-0.3, 0.3] }],
    // 奥: 2階の台に 白と黒の2台(正面をこちらに)
    ['cr_gallery', 0, -12.4, 0, { w: 4.4, d: 5.6, y0: 1.4 }],
    ['cr_car', -1.07, -12.6, 0, { y: 1.73, L: 4.4, W: 1.95, style: 'gt', color: 0xeef0f2, roof: 0x16171a, glass: 0x1c2a36, rim: 0x1c1d20, cap: 0xd4a640 }],
    ['cr_car', 1.07, -12.6, 0, { y: 1.73, L: 4.4, W: 1.95, style: 'wedge', color: 0x121316, rim: 0xd4a640, cap: 0x121316, wingColor: 0x121316 }],
    ['cr_rig', 0, -12.2, 0, { w: 4.4, d: 2.0, y0: 3.6, rods: [-0.3, 0.3], rz: -0.7 }],
    ['cr_led', 0, -15.2, 0, { y: 1.75, w: 4.4, h: 2.5 }],
    ['cr_plant', -2.4, -4.6, 0], ['cr_plant', 2.4, -5.0, 0],
  ],
};
