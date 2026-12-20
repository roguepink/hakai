// 9面「高級車のショールーム」(v2)。夕方の大きなガラス窓・つやのある大理石の床。
//   まん中の回転台に オリジナルの高級スポーツカー 1台(実在の車種に似せない)。まわりに 受付・パンフレットの台・タイヤの展示・ガラスの壁・2階のラウンジ。
//   物の名前は cr_ で始める。車は props の cr_car 1つ(ほかの場所にも置ける)
//
// 車の作り: 上から見た 細かい升目(横 0.1m × 前後 0.08m)ごとに、なめらかな式で 高さを決めた 縦の柱を立てる。
//   となりの柱との 高さの差は 数cm なので、継ぎ目のない 1枚の曲面に見える(レゴのような段にならない)。
//   車体は 部品ごとに 別の物: 骨組み(芯)・ボンネット・トランク・ドア左右・前後のバンパー・ミラー・ホイールのふた・タイヤ・ガラス5枚・ライト。
//   当てるたびに 部品が 1つずつ 外れて落ち、ガラスは 細かく 割れて飛び、最後に 骨組みが 崩れる。車体は つやのある塗装(paint・いちばん かたい)。
const lerp = (pts, t) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, ya] = pts[i - 1], [b, yb] = pts[i]; return ya + (yb - ya) * (t - a) / (b - a); }
  return pts[pts.length - 1][1];
};
const sstep = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const DARK = 0x0d0e10, TRIM = 0x1a1b1e, CHROME = 0xd8dce2;

// タイヤ1本(横から見て 丸い: 細かい升目で 円を作る)+ ホイール(銀の5本スポーク・奥は暗い)+ まん中のふた
//   xc = タイヤのまん中の x、az = 車軸の z、sx = 外側の向き、R = 半径、y0 = 下の高さ
function tire(K, P, xc, az, sx, R, o) {
  const T = K.body('cr_tire', { snd: 'car_crush' }), RIM = K.body('cr_rim', { stick: true, snd: 'metal' }), CAP = K.body('cr_cap', { stick: true, snd: 'gold_clang' });
  const hw = o.tw || 0.13, n = 14, c = 2 * R / n, y0 = o.y0 || 0, xo = xc + sx * hw, xi = xc - sx * hw;
  const span = (a, b) => [Math.min(a, b), Math.max(a, b)];
  for (let jy = 0; jy < n; jy++) for (let jz = 0; jz < n; jz++) {
    const yc = (jy + 0.5) * c, zc = az - R + (jz + 0.5) * c, dy = yc - R, dz = zc - az, r = Math.hypot(dy, dz);
    if (r > R - c * 0.25) continue;
    if (r > R * 0.69) {   // ゴム(外のふちは 少し内へ丸める)
      const bulge = r > R * 0.9 ? 0.015 : 0;
      P.b(T, xc, y0 + jy * c, zc, 2 * hw - bulge * 2, c, c, 'rubber', r > R * 0.82 ? 0x121214 : 0x1c1c1f, 1);
      continue;
    }
    // ホイール: リム(外の輪)・スポーク5本・まん中 は 銀、ほかは 奥の暗い所
    const ang = Math.atan2(dy, dz), f = (((ang / (2 * Math.PI)) * 5 + 10.08) % 1);
    const silver = r > R * 0.58 || r < R * 0.2 || f < 0.2;
    if (silver) { const [a, b] = span(xi + sx * 0.02, xo + sx * (r > R * 0.58 ? 0.006 : 0.012)); P.b(RIM, (a + b) / 2, y0 + jy * c, zc, b - a, c, c, 'chrome', r > R * 0.58 ? 0xc4c8ce : (o.rim || 0xdde1e6), 1); }
    else { const [a, b] = span(xi, xo - sx * 0.05); P.b(T, (a + b) / 2, y0 + jy * c, zc, b - a, c, c, 'rubber', 0x222326, 1); }
  }
  // ブレーキ(スポークの奥に 色つきの はさみ)
  { const [a, b] = span(xo - sx * 0.07, xo - sx * 0.045); P.b(T, (a + b) / 2, y0 + R + R * 0.22, az - R * 0.38, b - a, R * 0.28, R * 0.2, 'paint', o.caliper || 0xd4a640, 1); }
  // まん中の ふた(金色の小さな丸)
  { const [a, b] = span(xo, xo + sx * 0.022); P.b(CAP, (a + b) / 2, y0 + R - 0.045, az, b - a, 0.09, 0.09, 'gold', o.cap || 0xd4a640, 1);
    const [a2, b2] = span(xo + sx * 0.018, xo + sx * 0.03); P.b(CAP, (a2 + b2) / 2, y0 + R - 0.025, az, b2 - a2, 0.05, 0.05, 'paint', 0x111214, 1); }
}

// 車1台。正面が +z。o: { color, glass, leather, rim, caliper, roof }
function car(K, P, o) {
  const L = 4.7, W = 2.0, R = 0.35, yb = 0.12, zf = 1.43, zr = -1.45, ra = R + 0.08;
  const dx = 0.1, dz = 0.08, nx = Math.round(W / dx), nz = Math.round(L / dz);
  const col = o.color || 0xb3101c, tint = o.glass || 0x1c2833;
  const T = (z) => (z + L / 2) / L, gss = (d) => Math.exp(-(d / 0.6) * (d / 0.6));
  const bump = (z) => Math.max(gss(z - zf), gss(z - zr));
  // 形は「平らな面+くっきりした角」で作る(箱で 曲面を まねると 段々の しま模様に なるため)。
  //   ボンネット・トランク・屋根は 平ら、横は まっすぐ立つ。角だけ 2〜3段 落として 丸く見せる
  // 上から見た 車のはば(前後の 角は 段で 落とす・タイヤの所は 少し ふくらむ)
  const inF = (z) => Math.max(...[zf, zr].map((az) => (Math.abs(z - az) < 0.62 ? 1 : 0)));
  const hwAt = (z) => lerp([[0, 0.84], [0.02, 0.9], [0.05, 0.94], [0.9, 0.94], [0.955, 0.9], [0.985, 0.82], [1, 0.74]], T(z)) + 0.04 * inF(z);
  // まん中の 車体の上の線(後ろ→前): 平らな トランク → 平らで 長い ボンネット → 前の はしだけ 落とす
  const hcAt = (z) => lerp([[0, 0.66], [0.025, 0.72], [0.06, 0.76], [0.62, 0.76], [0.66, 0.74], [0.95, 0.72], [0.975, 0.68], [1, 0.64]], T(z));
  // 車体の上の高さ: 横の はしで 2段 落とす(肩)。タイヤの上は 1段 高い(くっきりした フェンダー)
  const hbAt = (ax, z) => { const hw = hwAt(z), u = ax / hw; let h = hcAt(z); if (u > 0.9) h -= 0.04; if (u > 0.97) h -= 0.04; return h; };
  // ガラスの屋根の線: 前のガラスは 寝かせ、屋根は 低く 平ら、後ろへ なだらかに 下がる(ファストバック)
  const ROOF = [[0.08, 0.76], [0.16, 0.82], [0.24, 0.89], [0.32, 0.97], [0.4, 1.04], [0.44, 1.08], [0.54, 1.08], [0.58, 1.02], [0.62, 0.94], [0.655, 0.84], [0.67, 0.78]];
  const CW = 0.72;   // 屋根の はば(半分)
  const htAt = (ax, z) => { const t = T(z); if (t < 0.08 || t > 0.67) return 0; return lerp(ROOF, t) - (ax > CW - 0.12 ? 0.04 : 0); };
  const floorY = 0.3, cab = (ax, t) => ax < 0.6 && t > 0.3 && t < 0.6;
  const archTop = (ax, z) => { const hw = hwAt(z); if (ax < hw - 0.4) return 0; let y = 0; for (const az of [zf, zr]) { const d = z - az; if (Math.abs(d) < ra) y = Math.max(y, R + Math.sqrt(ra * ra - d * d)); } return y; };

  const C = K.body('cr_car', { once: 'car_alarm', snd: 'car_crush' });            // 骨組み(芯)
  const HOOD = K.body('cr_hood', { snd: 'car_crush' }), TRUNK = K.body('cr_trunk', { snd: 'car_crush' });
  const DOOR = { '-1': K.body('cr_door', { snd: 'car_crush' }), '1': K.body('cr_door', { snd: 'car_crush' }) };
  const BF = K.body('cr_bumper', { stick: true, snd: 'car_crush' }), BR = K.body('cr_bumper', { stick: true, snd: 'car_crush' });
  const gl = (nm) => K.body(nm, { shatter: true, stick: true, snd: 'glass_big' });
  const GW = gl('cr_windshield'), GR = gl('cr_roofglass'), GB = gl('cr_rearglass'), GS = { '-1': gl('cr_sideglass'), '1': gl('cr_sideglass') };
  const gcell = [0.1, 0.08, 0.08];   // ガラスは 小さく切る(割れると 細かい破片が たくさん)
  const SEAM = K.body('cr_seam', { stick: true, snd: 'plastic' }), RAIL = K.body('cr_roofrail', { stick: true, snd: 'car_crush' }), FEN = K.body('cr_fender', { stick: true, snd: 'car_crush' });
  // 床下(前の車軸から 後ろの車軸まで 続く 黒い台)。片方の足が欠けても 車ぜんぶが すぐ倒れないように 長く支える
  P.b(C, 0, 0, (zf + zr) / 2, W - 0.84, yb, zf - zr + 0.4, 'metal', DARK, [0.58, yb, 0.5]);

  // 柱は いったん 集めて、同じ物・同じ高さ・同じ色の となり同士を 大きな1つの箱に まとめる
  //   (高さは 2cm きざみ → 広い面は 継ぎ目のない 1枚になり、曲面は 2cm の 細い等高線だけになる)
  const Q = 0.02, q = (v) => Math.round(v / Q) * Q, qg = (v) => Math.round(v / 0.01) * 0.01, segs = new Map(), bid = new Map();
  const seg = (B, i, j, y0, y1, mat, cc, cell) => {
    y0 = qg(y0); y1 = qg(y1); if (y1 - y0 < 0.008) return;
    if (!bid.has(B)) bid.set(B, bid.size);
    const key = bid.get(B) + '|' + y0.toFixed(2) + '|' + y1.toFixed(2) + '|' + mat + '|' + cc;
    let g = segs.get(key); if (!g) segs.set(key, g = { B, y0, y1, mat, cc, cell, set: new Set() });
    g.set.add(i * 1000 + j);
  };
  const edgeZ = {};   // x ごとの いちばん前・後ろ(ライト・グリルを貼る)
  const topAt = {};   // (i, j) → 車体の上の高さ
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -W / 2 + (i + 0.5) * dx, z = -L / 2 + (j + 0.5) * dz, ax = Math.abs(x), t = T(z), sx = x < 0 ? -1 : 1;
    const hw = hwAt(z); if (ax > hw) continue;
    const at = archTop(ax, z), ybot = q(Math.max(yb, at));
    let h = q(hbAt(ax, z)); if (at) h = Math.max(h, q(ybot + 0.06));   // タイヤの上は 輪に そって ふくらむ(フェンダー)
    topAt[i + ',' + j] = q(h);
    const e = edgeZ[i] || (edgeZ[i] = { f: -9, b: 9 }); e.f = Math.max(e.f, z + dz / 2); e.b = Math.min(e.b, z - dz / 2);
    const outer = ax > hw - 0.1;
    const put = (B, y0, y1, mat, cc) => seg(B, i, j, y0, y1, mat, cc, null);
    // 前後のバンパー(はしの 3列): 下は 黒いあご、上は 車体の色
    if (t > 0.945 || t < 0.04) {
      const B = t > 0.5 ? BF : BR, lip = Math.min(h, ybot + 0.09);
      put(B, ybot, lip, 'plastic', TRIM); put(B, lip, h, 'paint', col); continue;
    }
    // 下のすき間の 黒い帯(横の はし・タイヤの間)
    const skirtTop = outer && !at ? 0.27 : ybot;
    if (skirtTop > ybot) put(C, ybot, skirtTop, 'plastic', TRIM);
    const y0 = Math.max(ybot, skirtTop);
    // ドア(横の はしの列・前後の タイヤの間)
    if (outer && t > 0.33 && t < 0.62 && !at) {
      put(DOOR[sx], y0, h - 0.025, 'paint', col);
      put(DOOR[sx], h - 0.025, h, 'chrome', CHROME);   // 窓の下の 銀の線
      continue;
    }
    if (at) { put(FEN, y0, h, 'paint', col); continue; }   // タイヤの上の フェンダー(輪に そった 弧。別の部品)
    if (cab(ax, t)) { put(C, y0, floorY, 'fabric', 0x16171a); continue; }   // 中の床(黒い じゅうたん)
    // ボンネット・トランク(上の 6cm の板)・残りは 骨組み
    const skin = !outer && t > 0.64 ? HOOD : !outer && t < 0.17 && t > 0.04 ? TRUNK : null;
    if (skin) { put(C, y0, h - 0.06, 'paint', col); put(skin, h - 0.06, h, 'paint', col); }
    else put(C, y0, h, 'paint', col);
  }
  // ガラスの屋根(柱の上に 屋根の線まで)。横の 1列は 横の窓(前後の はしは 車体の色の 細い柱)
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -W / 2 + (i + 0.5) * dx, z = -L / 2 + (j + 0.5) * dz, ax = Math.abs(x), t = T(z), sx = x < 0 ? -1 : 1;
    if (ax > CW) continue;
    const h = topAt[i + ',' + j]; if (h == null) continue;
    const ht = qg(htAt(ax, z)); if (ht < h + 0.03) continue;
    const g = (B, y0, y1, mat, cc, cl) => seg(B, i, j, y0, y1, mat, cc, cl);
    if (ax > CW - 0.12) {   // 横の列
      if (t > 0.31 && t < 0.585) { g(C, h, h + 0.04, 'plastic', TRIM, null); g(GS[sx], h + 0.04, ht - 0.04, 'paint', tint, gcell); g(RAIL, ht - 0.04, ht, 'paint', o.roof || TRIM, null); }
      else g(C, h, ht, 'paint', t < 0.31 ? col : o.roof || TRIM, null);   // 後ろの太い柱(車体の色)・前の細い柱(黒)
      continue;
    }
    const sk = 0.085;
    if (t >= 0.545) g(GW, ht - sk, ht, 'paint', tint, gcell);
    else if (t >= 0.39) g(GR, ht - sk, ht, 'paint', tint, gcell);
    else if (t >= 0.16) g(GB, ht - sk, ht, 'paint', tint, gcell);
    else g(C, h, ht, 'paint', col, null);
  }
  // まとめて 置く: 前後に のばし、そのあと 横に のばす(長方形)
  for (const g of segs.values()) {
    const left = new Set(g.set), cl = g.cell || [0.22, Math.max(0.06, Math.min(0.3, g.y1 - g.y0)), 0.26];
    const keys = [...left].sort((a, b) => a - b);
    for (const k0 of keys) {
      if (!left.has(k0)) continue;
      const i0 = Math.floor(k0 / 1000), j0 = k0 % 1000; let j1 = j0;
      while (left.has(i0 * 1000 + j1 + 1)) j1++;
      let i1 = i0;
      for (;;) { let ok = true; for (let j = j0; j <= j1; j++) if (!left.has((i1 + 1) * 1000 + j)) { ok = false; break; } if (!ok) break; i1++; }
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) left.delete(i * 1000 + j);
      const x0 = -W / 2 + i0 * dx, x1 = -W / 2 + (i1 + 1) * dx, z0 = -L / 2 + j0 * dz, z1 = -L / 2 + (j1 + 1) * dz;
      P.b(g.B, (x0 + x1) / 2, g.y0, (z0 + z1) / 2, x1 - x0, g.y1 - g.y0, z1 - z0, g.mat, g.cc, cl);
    }
  }
  // 継ぎ目の線(ドアの前後・ボンネットの後ろ)
  const zAt = (t) => -L / 2 + t * L;
  for (const sx of [-1, 1]) for (const t of [0.33, 0.62]) {
    const z = zAt(t), hw = hwAt(z), ax = Math.floor(hw / dx - 0.5) * dx + dx / 2 + dx / 2, h = hbAt(hw - 0.05, z);
    P.b(SEAM, sx * (ax - 0.006), 0.28, z, 0.018, h - 0.31, 0.012, 'plastic', 0x050506, [0.018, 0.15, 0.012]);
  }
  for (let i = 0; i < nx; i++) {
    const x = -W / 2 + (i + 0.5) * dx, ax = Math.abs(x), z = zAt(0.64) + 0.002; if (ax > 0.86) continue;
    const h = hbAt(ax, z); P.b(SEAM, x, h - 0.012, z, dx, 0.016, 0.012, 'plastic', 0x050506, 1);
  }
  // ドアの取っ手(銀)
  const DH = K.body('cr_handle', { stick: true, snd: 'metal' });
  for (const sx of [-1, 1]) { const z = zAt(0.4), hw = hwAt(z), xe = Math.floor(hw / dx - 0.5) * dx + dx; P.b(DH, sx * (xe + 0.002), hbAt(hw - 0.05, z) - 0.12, z, 0.02, 0.025, 0.16, 'chrome', CHROME, 1); }

  // 前: 細長い ライト(左右 別々に割れる)・まん中の グリル(黒い あみ+銀の枠)
  const front = (i) => edgeZ[i] ? edgeZ[i].f : null, back = (i) => edgeZ[i] ? edgeZ[i].b : null;
  for (const sx of [-1, 1]) {
    const HL = K.body('cr_headlight', { shatter: true, stick: true, snd: 'glass_small' });
    for (let i = 0; i < nx; i++) {
      const x = -W / 2 + (i + 0.5) * dx, ax = Math.abs(x); if (Math.sign(x) !== sx || ax < 0.42 || ax > 0.88) continue;
      const zf0 = front(i); if (zf0 == null) continue;
      const h = topAt[i + ',' + Math.round((zf0 - dz / 2 + L / 2) / dz - 0.5)] || 0.5;
      const yL = h - 0.075 + (ax - 0.42) * 0.06;   // 外へ 少し上がる 細い線
      P.b(HL, x, yL, zf0 + 0.002, dx, 0.035, 0.026, 'lamp', 0xf4f8ff, 1);
      if (ax > 0.6) P.b(HL, x, yL - 0.045, zf0 + 0.001, dx, 0.014, 0.024, 'led', 0xffd27a, 1);   // 下の 細い 黄色の線
    }
  }
  const GRL = K.body('cr_grille', { stick: true, snd: 'plastic' });
  for (let i = 0; i < nx; i++) {
    const x = -W / 2 + (i + 0.5) * dx, ax = Math.abs(x); if (ax > 0.4) continue;
    const zf0 = front(i);
    P.b(GRL, x, 0.2, zf0, dx, 0.16, 0.03, 'plastic', 0x0a0a0c, 1);
    for (const y of [0.24, 0.29]) P.b(GRL, x, y, zf0 + 0.012, dx, 0.01, 0.02, 'chrome', 0x9aa0a8, 1);   // あみの 横の線
    P.b(GRL, x, 0.34, zf0 + 0.012, dx, 0.016, 0.02, 'chrome', CHROME, 1);   // 上の 銀の枠
  }
  // 後ろ: 横いっぱいの 赤い帯のライト・黒い ディフューザー・マフラー4本
  const TL = K.body('cr_taillight', { shatter: true, stick: true, snd: 'glass_small' });
  for (let i = 0; i < nx; i++) {
    const x = -W / 2 + (i + 0.5) * dx, ax = Math.abs(x), zb0 = back(i); if (zb0 == null || ax > 0.86) continue;
    const h = topAt[i + ',' + Math.round((zb0 + dz / 2 + L / 2) / dz - 0.5)] || 0.5;
    P.b(TL, x, h - 0.1, zb0 - 0.004, dx, 0.04, 0.036, 'lamp', ax > 0.7 ? 0xff2030 : 0xd0101c, 1);
  }
  const EX = K.body('cr_exhaust', { stick: true, snd: 'metal' });
  for (const x of [-0.5, -0.36, 0.36, 0.5]) { const i = Math.floor((x + W / 2) / dx); P.b(EX, x, 0.19, back(i) - 0.018, 0.09, 0.07, 0.06, 'chrome', CHROME, 1); }
  // ミラー(ドアの上の 前のはし。黒い足+車体の色の かさ)
  for (const sx of [-1, 1]) {
    const M = K.body('cr_mirror', { snd: 'car_crush' }), z = zAt(0.6) - 0.06, hw = hwAt(z), xe = Math.floor(hw / dx - 0.5) * dx + dx / 2, h = hbAt(xe, z);
    P.b(M, sx * xe, h, z, 0.05, 0.08, 0.07, 'plastic', TRIM, 1);
    P.b(M, sx * (xe + 0.09), h + 0.06, z - 0.01, 0.2, 0.1, 0.12, 'paint', col, 1);
    P.b(M, sx * (xe + 0.09), h + 0.075, z - 0.075, 0.16, 0.07, 0.012, 'chrome', 0x9aa6b4, 1);   // 鏡
  }
  // 中: 2つの座席・ダッシュボード・ハンドル(窓から見える)
  const IN = K.body('cr_seat', { snd: 'soft' }), lth = o.leather || 0x8a4a26;
  for (const sx of [-1, 1]) {
    const xs = sx * 0.3, zs = zAt(0.42);
    P.b(IN, xs, floorY, zs, 0.46, 0.12, 0.5, 'fabric', lth, [0.23, 0.12, 0.25]);
    P.b(IN, xs, floorY + 0.12, zs + 0.02, 0.36, 0.03, 0.42, 'fabric', 0x6a361a, 1);   // 座面の みぞ
    P.b(IN, xs, floorY, zs - 0.31, 0.46, 0.52, 0.12, 'fabric', lth, [0.23, 0.26, 0.12]);
    P.b(IN, xs, floorY + 0.52, zs - 0.31, 0.26, 0.14, 0.1, 'fabric', lth, 1);
  }
  P.b(IN, 0, floorY, zAt(0.44), 0.16, 0.2, 0.7, 'plastic', TRIM, [0.16, 0.2, 0.35]);   // まん中の ひじかけ
  const zd = zAt(0.57);
  P.b(IN, 0, floorY, zd, 1.16, 0.42, 0.2, 'plastic', 0x1a1b1e, [0.29, 0.21, 0.2]);   // ダッシュボード
  P.b(IN, 0, floorY + 0.42, zd + 0.02, 1.16, 0.02, 0.16, 'fabric', lth, [0.29, 0.02, 0.16]);
  P.b(IN, -0.3, floorY + 0.28, zd - 0.115, 0.05, 0.05, 0.055, 'plastic', 0x2a2b2e, 1);   // ハンドルの軸
  for (const [cx, cy, w, h] of [[0, 0.17, 0.32, 0.04], [0, -0.17, 0.32, 0.04], [-0.14, 0, 0.04, 0.3], [0.14, 0, 0.04, 0.3], [0, 0, 0.1, 0.1], [0, 0, 0.26, 0.03]])
    P.b(IN, -0.3 + cx, floorY + 0.3 + cy - h / 2, zd - 0.145, w, h, 0.04, 'plastic', cx === 0 && cy === 0 ? 0x3a3b3e : 0x222326, 1);   // ハンドル(輪)
  P.b(IN, 0.15, floorY + 0.36, zd - 0.105, 0.24, 0.1, 0.012, 'screen', 0x4a8ad0, 1);   // 画面
  // タイヤ4本
  for (const az of [zf, zr]) for (const sx of [-1, 1]) tire(K, P, sx * (W / 2 - 0.16), az, sx, R, o);
}

export default {
  id: 'v2-cars', no: 9,
  title: '高級車ショールーム', sub: 'ピカピカの 車を',
  color: '#6a2a2a', time: 60, hp: 1.45, backdrop: 'dusk',
  camera: { pos: [1.15, 1.8, -1.0], look: [-0.3, 0.5, -5.7], fov: 56 },
  light: { sky: '#ffe8d6', ground: '#5a4a44', skyPower: 0.8, sunPower: 0.6, sunColor: '#ffb070', sun: [-1, 0.45, -0.6], bg: '#2a1c22',
    points: [{ pos: [0.8, 3.2, -3.6], color: '#fff4e8', power: 12, distance: 8 }, { pos: [0, 3.1, -10.4], color: '#ffe8d4', power: 13, distance: 8 }] },
  spot: { pos: [1.2, 4.3, -2.6], target: [0, 0.4, -5.5], power: 90, angle: 0.95 },
  blast: 0.74,   // 1発で 車の板が ごっそり欠けるように 大きめ
  bgm: { tempo: 104, key: 'A', mood: 'elegant' },
  room: { x0: -2.75, x1: 2.75, zf: 0.9, zb: -15.2, h: 4.6, wall: 0xe8e6e2, baseColor: 0x3a3a3e,
    windowsL: [[-14.4, -11.0], [-10.3, -6.9], [-6.2, -2.8]], windowsR: [[-14.4, -11.0]], winY: [0.15, 4.0], glass: 0xd8e8f2,
    floor: { mat: 'marble', colors: [0xe2e2e4, 0xc9cace], tile: 1.0 },
    pillarX: [-2.45, 2.45], pillarZ: [-8.6, -13.6], pillarColor: 0xf0efec, pillarMat: 'plaster', pillarSize: 0.42,
    beamColor: 0xdedcd8, ceilColor: 0xf2f1ee, lampX: [-1.5, 1.5], lampZ: [-3.0, -5.6], lampColor: 0xfff8ec },
  props: {
    cr_car(K, P, o) { car(K, P, o); },   // 車1台(ほかの場所にも置ける。o.y で台の高さ)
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
      const w = o.w, d = o.d, y0 = o.y0, th = 0.3, cs = 0.4;
      // 柱: うしろに2本・前は まん中に太い1本(前の1本を壊すと 台ごと前へ落ちる)
      for (const [x, z, sz] of [[-w / 2 + 0.45, -d / 2 + 0.4, cs], [w / 2 - 0.45, -d / 2 + 0.4, cs], [0, d / 2 - 0.45, 0.52]]) {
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
    // タイヤの見本(白い台の上に 1本を立てる。ホイールの面が x の向き)
    cr_wheel(K, P, o) {
      const B = K.body('cr_wplinth'); P.b(B, 0, 0, 0, 0.5, 0.5, 0.9, 'marble', 0xf0f0ee, [0.25, 0.25, 0.3]);
      P.b(B, 0, 0.5, 0, 0.54, 0.02, 0.94, 'chrome', CHROME, [0.27, 0.02, 0.47]);
      tire(K, P, 0, 0, 1, 0.34, { y0: 0.52, rim: o.rim || 0xdde1e6, caliper: o.caliper || 0xc0202a });
    },
    // 受付(白い つやのある カウンター+木の帯+光る線・上に 画面と 花びん・うしろに いす)。長い向きが z
    cr_desk(K, P, o) {
      const B = K.body('cr_desk', { snd: 'wood' }), l = o.l || 2.0, d = 0.7, h = 1.0;
      P.b(B, 0, 0, 0, d - 0.1, 0.08, l - 0.1, 'plastic', 0x2a2a2e, [0.3, 0.08, 0.5]);
      P.b(B, 0, 0.08, 0, d, h - 0.12, l, 'paint', 0xf2f2f0, [0.35, 0.3, 0.4]);
      P.b(B, d / 2 + 0.01 - 0.012, 0.5, 0, 0.032, 0.16, l, 'wood', 0x8a5a34, [0.032, 0.16, 0.5]);   // 木の帯
      P.b(B, 0, h - 0.04, 0, d + 0.1, 0.04, l + 0.06, 'marble', 0x1e1e22, [0.4, 0.04, 0.5]);       // 黒い天板
      const L = K.body('cr_deskled', { stick: true }); P.b(L, d / 2 + 0.05 - 0.012, h - 0.06, 0, 0.024, 0.02, l, 'led', 0xffe2b0, [0.024, 0.02, 0.5]);
      const S = K.body('cr_monitor', { snd: 'tv_break' });
      P.b(S, -0.15, h, -0.45, 0.16, 0.02, 0.2, 'metal', 0x2a2b2e, 1); P.b(S, -0.15, h + 0.02, -0.45, 0.04, 0.2, 0.04, 'metal', 0x2a2b2e, 1);
      P.b(S, -0.15, h + 0.17, -0.45, 0.03, 0.3, 0.5, 'plastic', 0x111214, [0.03, 0.15, 0.25]);
      P.b(S, -0.15 + 0.027, h + 0.19, -0.45, 0.006, 0.26, 0.46, 'screen', 0x3a6ab0, 1);
      const V = K.body('cr_vase', { snd: 'ceramic_break' });
      P.b(V, -0.05, h, 0.6, 0.14, 0.26, 0.14, 'ceramic', 0xf4f2ee, 1);
      for (const [x, y, z, sz] of [[-0.05, h + 0.26, 0.6, 0.18], [-0.02, h + 0.4, 0.64, 0.1]]) P.b(V, x, y, z, sz, sz * 0.8, sz, 'fabric', 0x2f6a3a, 1);
      const C = K.body('cr_chair', { snd: 'plastic' }), cx = -d / 2 - 0.45;
      P.b(C, cx, 0, 0, 0.5, 0.04, 0.5, 'chrome', CHROME, [0.25, 0.04, 0.25]); P.b(C, cx, 0.04, 0, 0.06, 0.4, 0.06, 'chrome', CHROME, 1);
      P.b(C, cx, 0.44, 0, 0.5, 0.1, 0.5, 'fabric', 0x1a1b1e, [0.25, 0.1, 0.25]); P.b(C, cx - 0.22, 0.54, 0, 0.08, 0.5, 0.46, 'fabric', 0x1a1b1e, [0.08, 0.25, 0.23]);
    },
    // パンフレットの台(銀の わく+3段の 斜めの棚+色の パンフレット)
    cr_brochure(K, P, o) {
      const F = K.body('cr_bstand', { snd: 'metal' });
      P.b(F, 0, 0, 0, 0.6, 0.03, 0.4, 'chrome', CHROME, [0.3, 0.03, 0.4]);
      for (const x of [-0.27, 0.27]) P.b(F, x, 0.03, -0.12, 0.03, 1.3, 0.03, 'chrome', CHROME, [0.03, 0.33, 0.03]);
      P.b(F, 0, 1.33, -0.12, 0.6, 0.03, 0.03, 'chrome', CHROME, [0.3, 0.03, 0.03]);
      const cols = [[0xb3101c, 0xf2f2f0, 0x111214], [0xd4a640, 0x24323e, 0xb3101c], [0xf2f2f0, 0x111214, 0xd4a640]];
      for (let k = 0; k < 3; k++) {
        const y = 0.35 + k * 0.36, S = K.body('cr_shelf', { stick: true, snd: 'metal' });
        P.b(S, 0, y, -0.02, 0.51, 0.02, 0.2, 'chrome', 0xbfc3c8, [0.26, 0.02, 0.2]);
        P.b(S, 0, y + 0.02, 0.07, 0.51, 0.05, 0.015, 'chrome', 0xbfc3c8, [0.26, 0.05, 0.015]);
        P.b(S, 0, y, -0.11, 0.51, 0.25, 0.02, 'chrome', 0xbfc3c8, [0.26, 0.25, 0.02]);
        for (let m = 0; m < 3; m++) {
          const Bk = K.body('cr_book', { snd: 'paper' }), x = -0.17 + m * 0.17;
          P.b(Bk, x, y + 0.02, -0.04, 0.14, 0.2, 0.05, 'paper', cols[k][m], 1);
          P.b(Bk, x, y + 0.14, -0.04 + 0.025 + 0.004 - 0.012, 0.1, 0.03, 0.012, 'paper', cols[k][m] === 0xf2f2f0 ? 0x111214 : 0xf2f2f0, 1);
        }
      }
    },
    // ガラスの壁(銀の わく+大きなガラス 3枚)。x のはば w、高さ h
    cr_glasswall(K, P, o) {
      const w = o.w, h = o.h || 2.6, n = o.n || 3, pw = w / n;
      const F = K.body('cr_gwframe', { snd: 'metal' });
      P.b(F, 0, 0, 0, w, 0.05, 0.08, 'chrome', CHROME, [w / 6, 0.05, 0.08]);
      for (let i = 0; i <= n; i++) P.b(F, -w / 2 + i * pw + (i === 0 ? 0.025 : i === n ? -0.025 : 0), 0.05, 0, 0.05, h - 0.1, 0.08, 'chrome', CHROME, [0.05, (h - 0.1) / 4, 0.08]);
      P.b(F, 0, h - 0.05, 0, w, 0.05, 0.08, 'chrome', CHROME, [w / 6, 0.05, 0.08]);
      for (let i = 0; i < n; i++) { const G = K.body('cr_gwall', { shatter: true, stick: true, snd: 'glass_big' }); P.b(G, -w / 2 + (i + 0.5) * pw, 0.05, 0, pw - 0.05, h - 0.1, 0.024, 'glass', 0xd8eaf4, [0.25, 0.25, 0.024]); }
    },
    // 2階の ラウンジの ソファ(白い革)と 低いテーブル
    cr_sofa(K, P, o) {
      const S = K.body('cr_sofa', { snd: 'soft' }), w = o.w || 1.8;
      P.b(S, 0, 0, 0, w, 0.36, 0.8, 'fabric', 0xeeeae4, [w / 6, 0.18, 0.4]);
      P.b(S, 0, 0.36, -0.3, w, 0.4, 0.2, 'fabric', 0xe2ddd6, [w / 6, 0.2, 0.2]);
      for (const s of [-1, 1]) P.b(S, s * (w / 2 - 0.1), 0.36, 0.08, 0.2, 0.2, 0.56, 'fabric', 0xe2ddd6, [0.2, 0.2, 0.28]);
      const T = K.body('cr_table', { snd: 'glass_small' });
      P.b(T, 0, 0, 0.85, 0.5, 0.3, 0.5, 'marble', 0x1e1e22, [0.25, 0.3, 0.25]);
      P.b(T, 0, 0.3, 0.85, 0.7, 0.03, 0.6, 'marble', 0x2a2a30, [0.35, 0.03, 0.3]);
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
    // 天井から 1本の棒で さげた 大きな照明(白い枠+光る板)。枠を撃つと ちぎれて 落ちる
    cr_pendant(K, P, o) {
      const R = K.body('cr_pendant', { stick: true, lamp: true, landSnd: 'ceiling_fall' }), w = o.w || 1.8, d = o.d || 0.9, y0 = o.y0 || 3.2, top = 4.6, c = 0xf2f2f0;
      for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) P.b(R, 0, y0, z, w, 0.1, 0.1, 'metal', c, [0.18, 0.1, 0.1]);
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) P.b(R, x, y0, 0, 0.1, 0.1, d - 0.2, 'metal', c, [0.1, 0.1, 0.18]);
      P.b(R, 0, y0 + 0.02, 0, w - 0.2, 0.05, d - 0.2, 'lamp', 0xfff6e6, [0.2, 0.05, 0.2]);
      P.b(R, 0, y0 + 0.07, 0, 0.12, 0.04, d - 0.2, 'metal', 0xbfc2c6, [0.12, 0.04, 0.2]);
      P.b(R, 0, y0 + 0.11, 0, 0.04, top - y0 - 0.11, 0.04, 'metal', 0x9a9da2, [0.04, 0.3, 0.04]);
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
    // まん中: 回転台の上の 赤いスポーツカー(正面を こちらに)と 上の照明のわく
    ['cr_turn', 0, -5.5, 0, { r: 2.2 }],
    ['cr_car', 0, -5.5, 0, { y: 0.12, color: 0xb3101c, leather: 0x8a4a26, rim: 0xdde1e6, caliper: 0xd4a640 }],
    ['cr_rig', 0, -5.5, 0, { w: 4.4, d: 2.6, y0: 3.4, rods: [-0.3, 0.3] }],
    ['cr_rope', 0, -2.95, 0, { n: 3, sp: 1.05 }],
    ['cr_pendant', -0.2, -3.5, 0, { w: 2.0, y0: 3.0 }], ['cr_pendant', 0, -9.9, 0, { w: 2.2, y0: 3.6 }],
    // 手前: 左に 受付、右に パンフレットの台と タイヤの見本
    ['cr_desk', -1.55, -1.9, 0, { l: 1.8 }],
    ['cr_brochure', 2.05, -1.0, 0],
    ['cr_wheel', 1.95, -2.4, 2, { caliper: 0xc0202a }],
    ['cr_wheel', -1.95, -7.9, 0, { rim: 0x2a2b2e, caliper: 0xd4a640 }],
    ['cr_plant', 2.4, -4.3, 0], ['cr_plant', 2.4, -7.6, 0],
    // 奥: ガラスの壁 → 2階の ラウンジ(ソファ)→ いちばん奥に 夕焼けの 光る壁
    ['cr_glasswall', 0, -9.3, 0, { w: 5.46, h: 2.7, n: 3 }],
    ['cr_gallery', 0, -12.4, 0, { w: 4.4, d: 5.6, y0: 1.4 }],
    ['cr_sofa', 0, -13.3, 0, { y: 1.73, w: 2.2 }],
    ['cr_plant', -1.7, -11.2, 0, { y: 1.73 }], ['cr_plant', 1.7, -11.2, 0, { y: 1.73 }],
    ['cr_rig', 0, -12.2, 0, { w: 4.4, d: 2.0, y0: 3.6, rods: [-0.3, 0.3], rz: -0.7 }],
    ['cr_led', 0, -15.2, 0, { y: 1.75, w: 4.4, h: 2.5 }],
  ],
};
