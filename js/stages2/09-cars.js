// 9面「高級車のショールーム」(v2)。夕方の大きなガラス窓・つやのある大理石の床。
//   まん中の回転台に オリジナルの高級スポーツカー 1台(実在の車種に似せない)。まわりに 受付・パンフレットの台・タイヤの展示・ガラスの壁・2階のラウンジ。
//   物の名前は cr_ で始める。車は props の cr_car 1つ(ほかの場所にも置ける)
//   エリア5つ: ショールーム → 整備工場 → タイヤ倉庫 → (整備工場の奥)洗車場 → (洗車場の左)カー用品の売り場(さいご)。
//   車は エリア1の 1台だけ(少しずつ 壊れる 見せ場を そのままに)。うしろの部屋は 車のまわりの 物で つくる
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
  const hw = o.tw || 0.13, n = o.n || 14, c = 2 * R / n, y0 = o.y0 || 0, xo = xc + sx * hw, xi = xc - sx * hw;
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

// 寝かせた タイヤ1本(上から見て 黒い輪・まん中は あな)。cx, cz = まん中、y0 = 下の高さ
function flatTire(K, P, cx, y0, cz, r, h, lo) {   // lo = 奥の 棚の タイヤ(升目を 粗く・かたまりを へらす)
  const T = K.body('cr_flattire', { snd: 'tire_bounce' }), n = lo ? 6 : 8, c = 2 * r / n;
  for (let j = 0; j < n; j++) {
    const z = cz - r + (j + 0.5) * c; let run = null;
    const flush = () => { if (run) { P.b(T, cx + (run[0] + run[1]) / 2, y0, z, run[1] - run[0], h, c, 'rubber', 0x18181a, [0.3, h, c]); run = null; } };
    for (let i = 0; i < n; i++) {
      const x = -r + (i + 0.5) * c, d = Math.hypot(x, z - cz), on = d < r - c * 0.15 && d > r * 0.5;
      if (on) { if (run) run[1] = x + c / 2; else run = [x - c / 2, x + c / 2]; } else flush();
    }
    flush();
  }
  P.b(T, cx, y0 + h - 0.012, cz - r * 0.62, r * 0.5, 0.016, 0.03, 'paint', 0xd8d8d0, 1);   // 白い文字の帯(タイヤの横の 印)
}
// 車1台。正面が +z。o: { color, glass, leather, rim, caliper, roof }
// 寝かせた円(x-z の面)/立てた円(x-y の面)= 八角形の板。3本の帯(洗車場・売り場で 使う)
function dsk(P, B, cx, y0, cz, r, h, mat, col, cell) {
  for (const [zc, bw, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) { const w = 2 * r * hw; P.b(B, cx, y0, cz + zc * r, w, h, bw * r + 0.002, mat, col, cell || [w > 0.7 ? w / 2 : w, h, bw * r + 0.002]); }
}
function dskV(P, B, cx, cy, cz, r, d, mat, col) {
  for (const [yc, bh, hw] of [[0, 1.0, 1.0], [0.75, 0.5, 0.7], [-0.75, 0.5, 0.7]]) { const w = 2 * r * hw; P.b(B, cx, cy + yc * r - bh * r / 2, cz, w, bh * r + 0.002, d, mat, col, [w > 0.7 ? w / 2 : w, bh * r + 0.002, d]); }
}
function car(K, P, o) {
  const L = 4.7, W = 2.0, R = 0.35, yb = 0.12, zf = 1.43, zr = -1.45, ra = R + 0.08;
  const dx = 0.1, dz = o.lite ? 0.1 : 0.05, nx = Math.round(W / dx), nz = Math.round(L / dz);
  const col = o.color || 0xb3101c, tint = o.glass || 0x22323f;
  const T = (z) => (z + L / 2) / L, gss = (d) => Math.exp(-(d / 0.6) * (d / 0.6));
  const bump = (z) => Math.max(gss(z - zf), gss(z - zr));
  // 形は「平らな面+くっきりした角」で作る(箱で 曲面を まねると 段々の しま模様に なるため)。
  //   ボンネット・トランク・屋根は 平ら、横は まっすぐ立つ。角だけ 2〜3段 落として 丸く見せる
  // 上から見た 車のはば(前後の 角は 段で 落とす・タイヤの所は 少し ふくらむ)
  const inF = (z) => Math.max(...[zf, zr].map((az) => (Math.abs(z - az) < 0.62 ? 1 : 0)));
  const hwAt = (z) => lerp([[0, 0.84], [0.03, 0.92], [0.06, 0.94], [0.93, 0.94], [0.975, 0.9], [1, 0.8]], T(z)) + 0.04 * inF(z);
  // まん中の 車体の上の線(後ろ→前): 平らな トランク → 平らで 長い ボンネット → 前の はしだけ 落とす
  const hcAt = (z) => lerp([[0, 0.66], [0.025, 0.72], [0.06, 0.76], [0.62, 0.76], [0.66, 0.74], [0.95, 0.72], [1, 0.66]], T(z));
  // 車体の上の高さ: 横の はしで 2段 落とす(肩)。タイヤの上は 1段 高い(くっきりした フェンダー)
  const hbAt = (ax, z) => { const hw = hwAt(z), u = ax / hw; let h = hcAt(z); if (u > 0.93) h -= 0.04; return h; };
  // ガラスの屋根の線: 前のガラスは 寝かせ、屋根は 低く 平ら、後ろへ なだらかに 下がる(ファストバック)
  const ROOF = [[0.08, 0.76], [0.16, 0.82], [0.24, 0.89], [0.32, 0.97], [0.4, 1.04], [0.44, 1.08], [0.54, 1.08], [0.58, 1.02], [0.62, 0.94], [0.655, 0.84], [0.67, 0.78]];
  const CW = 0.72;   // 屋根の はば(半分)
  const htAt = (ax, z) => { const t = T(z); if (t < 0.08 || t > 0.67) return 0; return lerp(ROOF, t) - (ax > CW - 0.12 ? 0.04 : 0); };
  const floorY = 0.3, cab = (ax, t) => ax < 0.6 && t > 0.3 && t < 0.6;
  const archTop = (ax, z) => { const hw = hwAt(z); if (ax < hw - 0.4) return 0; let y = 0; for (const az of [zf, zr]) { const d = z - az; if (Math.abs(d) < ra) y = Math.max(y, R + Math.sqrt(ra * ra - d * d)); } return y; };

  // hpk = かたさ。骨組みが いちばん かたく、外の板(ボンネット・ドア・バンパー)は それより やわらかい → 外の部品から 1つずつ 外れていく
  const hk = o.hpk || 1;
  // dent = 撃つたびに 板が へこむ(見た目)・detach = その割合 こわれたら 部品ごと 外れて 落ちる
  const C = K.body('cr_car', { once: 'car_alarm', snd: 'car_crush', hpk: hk * 1.5, dent: true });            // 骨組み(芯)
  const HOOD = K.body('cr_hood', { snd: 'car_crush', hpk: hk, dent: true, detach: 0.4 }), TRUNK = K.body('cr_trunk', { snd: 'car_crush', hpk: hk, dent: true, detach: 0.4 });
  const DOOR = { '-1': K.body('cr_door', { snd: 'car_crush', hpk: hk, dent: true, detach: 0.35 }), '1': K.body('cr_door', { snd: 'car_crush', hpk: hk, dent: true, detach: 0.35 }) };
  const BF = K.body('cr_bumper', { stick: true, snd: 'car_crush', hpk: hk, dent: true, detach: 0.35 }), BR = K.body('cr_bumper', { stick: true, snd: 'car_crush', hpk: hk, dent: true, detach: 0.35 });
  const gl = (nm) => K.body(nm, { shatter: true, stick: true, snd: 'glass_big', crack: false });   // crack: false = 白くくもらず 1発で 薄いかけらに 割れる
  const GW = gl('cr_windshield'), GR = gl('cr_roofglass'), GB = gl('cr_rearglass'), GS = { '-1': gl('cr_sideglass'), '1': gl('cr_sideglass') };
  const gcell = [0.1, 0.08, 0.08];   // ガラスは 小さく切る(割れると 細かい破片が たくさん)
  const SEAM = K.body('cr_seam', { stick: true, snd: 'plastic' }), RAIL = K.body('cr_roofrail', { stick: true, snd: 'car_crush', hpk: hk, dent: true }), FEN = K.body('cr_fender', { stick: true, snd: 'car_crush', hpk: hk, dent: true });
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
    const left = new Set(g.set), cl = g.cell || (g.B === C ? [0.22, Math.max(0.06, Math.min(0.3, g.y1 - g.y0)), 0.26] : [0.14, Math.max(0.06, Math.min(0.2, g.y1 - g.y0)), 0.15]);   // 外の板は 小さく切る(外れても 大きな箱にならない)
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
    const M = K.body('cr_mirror', { snd: 'car_crush', detach: 0.25 }), z = zAt(0.6) - 0.06, hw = hwAt(z), xe = Math.floor(hw / dx - 0.5) * dx + dx / 2, h = hbAt(xe, z);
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
  if (!o.noTires) for (const az of [zf, zr]) for (const sx of [-1, 1]) tire(K, P, sx * (W / 2 - 0.16), az, sx, R, o);
  else for (const az of [zf, zr]) for (const sx of [-1, 1]) {   // リフトの上: タイヤを外して ブレーキの円盤と 黒い軸だけ(フェンダーの下に 見える)
    const D = K.body('cr_brake', { stick: true, snd: 'metal' }), xs = sx * (W / 2 - 0.42);
    P.b(D, sx * 0.5, yb - 0.04, az, 0.3, 0.28, 0.1, 'metal', DARK, 1);   // 軸(床下の台に つく)
    P.b(D, xs + sx * 0.08, R - 0.12, az, 0.05, 0.24, 0.24, 'chrome', 0x9a9ea4, 1);
    P.b(D, xs + sx * 0.1, R - 0.05, az - 0.15, 0.05, 0.1, 0.07, 'paint', o.caliper || 0xd4a640, 1);
  }
}

export default {
  id: 'v2-cars', no: 9,
  title: '高級車ショールーム', sub: 'ショールーム → 整備工場 → タイヤ倉庫 → 洗車場 → カー用品',
  color: '#6a2a2a', hp: 1.45, backdrop: 'dusk', starTime: 12,
  camera: { pos: [1.84, 1.6, -0.56], look: [-0.45, 0.82, -5.6], fov: 66 },   // 車に 1m 近づく   // 斜め前から 車ぜんぶ(手前に ロープの柱・札・展示台)
  light: { sky: '#ffe8d6', ground: '#5a4a44', skyPower: 0.8, sunPower: 0.6, sunColor: '#ffb070', sun: [-1, 0.45, -0.6], bg: '#2a1c22',
    points: [{ pos: [0.8, 3.2, -3.6], color: '#fff4e8', power: 12, distance: 8 }, { pos: [3.0, 3.6, -14.6], color: '#fff0dc', power: 13, distance: 12 }] },
  spot: { pos: [1.2, 4.3, -2.6], target: [0, 0.4, -5.3], power: 90, angle: 0.95 },
  blast: 0.74,   // 1発で 車の板が ごっそり欠けるように 大きめ
  bgm: { tempo: 104, key: 'A', mood: 'elegant' },
  props: {
    // ---- 整備工場 ----
    // 2本柱のリフト(青い柱+上の はり+車を 乗せる 腕4本)。車は o.y = 1.5 で 腕の上に 乗せる
    cr_lift(K, P, o) {
      const y = o.lift || 1.5, H = 3.5, col = 0x1f4f9a;
      for (const sx of [-1, 1]) {
        const C = K.body('cr_liftpost', { snd: 'metal' }), x = sx * 1.5;
        P.b(C, x, 0, 0, 0.6, 0.05, 0.7, 'metal', 0x4a4c50, [0.3, 0.05, 0.35]);
        P.b(C, x, 0.05, 0, 0.32, H - 0.05, 0.42, 'paint', col, [0.32, 0.35, 0.42]);
        P.b(C, x - sx * 0.17, 0.3, 0, 0.03, H - 0.6, 0.12, 'metal', 0x2a2c30, [0.03, 0.4, 0.12]);   // 内側の 溝
        P.b(C, x + sx * 0.17, 1.2, 0.12, 0.024, 0.26, 0.14, 'paint', 0xe0b020, 1);   // 黄色の 注意の札
        P.b(C, x, 0.9, -0.22, 0.04, H - 1.2, 0.04, 'rubber', 0x111214, [0.04, 0.4, 0.04]);   // 油の管
        const A = K.body('cr_liftarm', { stick: true, snd: 'metal' });
        P.b(A, x - sx * 0.27, y - 0.2, 0, 0.3, 0.3, 2.1, 'metal', 0x2a2c30, [0.3, 0.3, 0.35]);   // 柱を 上下する台(前後に のびて 腕を 支える)
        for (const z of [-0.95, 0.95]) {
          P.b(A, sx * 0.84, y - 0.13, z, 1.02, 0.13, 0.14, 'metal', 0x3a3c40, [0.34, 0.13, 0.14]);
          P.b(A, sx * 0.42, y - 0.02, z, 0.2, 0.02, 0.2, 'rubber', 0x111214, 1);   // 受けの ゴム
        }
      }
      const T = K.body('cr_lifttop', { snd: 'metal' }); P.b(T, 0, H, 0, 3.32, 0.18, 0.42, 'paint', col, [0.4, 0.18, 0.42]);
      P.b(T, 0, H - 0.1, 0.215 - 0.012, 1.4, 0.112, 0.024, 'paint', 0xf2f2f0, [0.35, 0.1, 0.02]);   // 白い 札
    },
    // エンジン台(赤い 台車)の上の V型エンジン(灰色の かたまり・赤い ふた・銀の 吸気・前に プーリーとベルト)。長い向きは x
    cr_engine(K, P, o) {
      const S = K.body('cr_estand', { snd: 'metal' }), red = 0xc0201a;
      for (const x of [-0.4, 0.4]) for (const z of [-0.3, 0.3]) P.b(S, x, 0, z, 0.08, 0.08, 0.08, 'rubber', 0x141416, 1);   // 車輪
      for (const z of [-0.3, 0.3]) P.b(S, 0, 0.08, z, 0.96, 0.06, 0.09, 'paint', red, [0.32, 0.06, 0.09]);
      P.b(S, 0, 0.08, 0, 0.08, 0.06, 0.52, 'paint', red, [0.08, 0.06, 0.26]);
      for (const x of [-0.3, 0.3]) for (const z of [-0.3, 0.3]) P.b(S, x, 0.14, z, 0.07, 0.27, 0.07, 'paint', red, [0.07, 0.135, 0.07]);
      for (const x of [-0.3, 0.3]) P.b(S, x, 0.41, 0, 0.09, 0.05, 0.68, 'paint', red, [0.09, 0.05, 0.34]);   // 受けの はり
      const E = K.body('cr_engine', { snd: 'metal', hpk: 1.3 }), blk = 0x5e6268, dk = 0x2a2c30;
      P.b(E, -0.02, 0.46, 0, 0.66, 0.13, 0.34, 'metal', dk, [0.22, 0.13, 0.17]);   // オイルパン
      P.b(E, -0.02, 0.59, 0, 0.8, 0.32, 0.44, 'metal', blk, [0.2, 0.16, 0.22]);    // ブロック
      for (const s of [-1, 1]) {
        P.b(E, -0.02, 0.91, s * 0.19, 0.76, 0.12, 0.2, 'metal', 0x6e7278, [0.19, 0.12, 0.2]);   // ヘッド(V の 左右)
        P.b(E, -0.02, 1.03, s * 0.2, 0.7, 0.08, 0.16, 'paint', red, [0.175, 0.08, 0.16]);        // 赤い ふた
        for (let k = 0; k < 4; k++) P.b(E, -0.29 + k * 0.18, 1.11, s * 0.2, 0.03, 0.015, 0.12, 'chrome', 0xd8dce2, 1);   // ふたの 銀の すじ
      }
      P.b(E, -0.04, 0.91, 0, 0.56, 0.16, 0.18, 'chrome', 0x9aa0a8, [0.19, 0.16, 0.18]);   // 吸気の 管(まん中)
      P.b(E, -0.04, 1.07, 0, 0.3, 0.05, 0.22, 'plastic', 0x16171a, [0.15, 0.05, 0.22]);    // エアクリーナー
      P.b(E, -0.04, 1.12, 0, 0.22, 0.04, 0.18, 'chrome', 0xd8dce2, [0.11, 0.04, 0.18]);
      P.b(E, 0.4, 0.55, 0, 0.06, 0.42, 0.36, 'metal', dk, [0.06, 0.21, 0.18]);            // 前の ふた
      P.b(E, 0.445, 0.57, 0, 0.04, 0.14, 0.14, 'chrome', 0xc4c8ce, 1);                      // プーリー(下)
      P.b(E, 0.445, 0.8, -0.08, 0.04, 0.12, 0.12, 'chrome', 0xc4c8ce, 1);                   // プーリー(上)
      P.b(E, 0.46, 0.78, 0.11, 0.06, 0.14, 0.12, 'metal', 0xa0a4aa, 1);                    // 発電機
      P.b(E, 0.468, 0.62, -0.015, 0.012, 0.26, 0.03, 'rubber', 0x111214, [0.012, 0.13, 0.03]);   // ベルト
      P.b(E, -0.47, 0.5, 0, 0.12, 0.46, 0.46, 'metal', 0x4a4c50, [0.12, 0.23, 0.23]);      // うしろの 円盤の ふた
      const X = K.body('cr_exman', { stick: true, snd: 'metal' });
      for (const s of [-1, 1]) {   // 排気の 管(横・さびた 銅色)
        P.b(X, -0.02, 0.7, s * 0.25, 0.66, 0.1, 0.07, 'metal', 0x9a5a30, [0.22, 0.1, 0.07]);
        for (let k = 0; k < 4; k++) P.b(X, -0.29 + k * 0.18, 0.8, s * 0.245, 0.06, 0.1, 0.05, 'metal', 0xa8683a, 1);
      }
    },
    // 部品の台(金属の 台の上に ブレーキの円盤・ピストン・歯車・ターボ・箱)。前は +z
    cr_parts(K, P, o) {
      const B = K.body('cr_ptable', { snd: 'metal' }), w = 1.2, d = 0.6, h = 0.86;
      for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const z of [-d / 2 + 0.04, d / 2 - 0.04]) P.b(B, x, 0, z, 0.05, h, 0.05, 'metal', 0x3a3c40, [0.05, 0.29, 0.05]);
      P.b(B, 0, 0.2, 0, w - 0.04, 0.03, d - 0.04, 'metal', 0x4a4c50, [0.3, 0.03, 0.28]);
      P.b(B, 0, h, 0, w, 0.04, d, 'metal', 0x7a8088, [0.2, 0.04, 0.2]);
      const y = h + 0.04;
      for (const [x, z] of [[-0.42, 0.13], [-0.42, -0.15]]) {   // ブレーキの 円盤(積んで)
        const D = K.body('cr_disc', { snd: 'metal' });
        P.b(D, x, y, z, 0.28, 0.03, 0.2, 'chrome', 0xb0b4ba, [0.14, 0.03, 0.2]); P.b(D, x, y, z, 0.2, 0.03, 0.28, 'chrome', 0xb0b4ba, [0.2, 0.03, 0.14]);
        P.b(D, x, y + 0.03, z, 0.1, 0.02, 0.1, 'metal', 0x5a5e64, 1);
      }
      for (let k = 0; k < 4; k++) { const Pi = K.body('cr_piston', { snd: 'metal' }); P.b(Pi, -0.12 + k * 0.1, y, 0.17, 0.08, 0.1, 0.08, 'chrome', 0xd0d4da, 1); P.b(Pi, -0.12 + k * 0.1, y + 0.1, 0.17, 0.03, 0.08, 0.03, 'metal', 0x6a6e74, 1); }
      const T = K.body('cr_turbo', { snd: 'metal' });   // ターボ(かたつむりの 形)
      P.b(T, 0.05, y, -0.1, 0.24, 0.2, 0.2, 'metal', 0x8a8e94, [0.12, 0.1, 0.2]); P.b(T, 0.2, y + 0.04, -0.1, 0.08, 0.12, 0.12, 'chrome', 0xd8dce2, 1); P.b(T, 0.05, y + 0.2, -0.1, 0.1, 0.06, 0.1, 'metal', 0x9a5a30, 1);
      const G = K.body('cr_gear', { snd: 'metal' });
      P.b(G, 0.38, y, 0.14, 0.24, 0.04, 0.24, 'metal', 0x6a6e74, [0.12, 0.04, 0.12]);
      for (const [gx, gz] of [[0.38, 0.275], [0.38, 0.005], [0.515, 0.14], [0.245, 0.14]]) P.b(G, gx, y, gz, 0.04, 0.04, 0.04, 'metal', 0x6a6e74, 1);   // 歯
      const Bx = K.body('cr_pbox', { snd: 'paper' });
      P.b(Bx, 0.4, y, -0.13, 0.26, 0.18, 0.22, 'paper', 0xc89a5a, [0.13, 0.09, 0.22]); P.b(Bx, 0.4, y + 0.18, -0.13, 0.26, 0.012, 0.06, 'paper', 0xe0c070, 1);
      const L = K.body('cr_plamp', { snd: 'metal' });   // 作業の 明かり(足つき)
      P.b(L, -0.2, y, -0.18, 0.12, 0.03, 0.12, 'metal', 0x2a2c30, 1); P.b(L, -0.2, y + 0.03, -0.18, 0.025, 0.36, 0.025, 'metal', 0x2a2c30, [0.025, 0.18, 0.025]);
      P.b(L, -0.2, y + 0.39, -0.16, 0.16, 0.08, 0.12, 'paint', 0xe0b020, 1); P.b(L, -0.2, y + 0.38, -0.1, 0.12, 0.012, 0.08, 'led', 0xfff4dc, 1);
    },
    // 赤い 工具の たな(引き出し 7段・銀の 取っ手・上に 工具)
    cr_tools(K, P, o) {
      const w = o.w || 1.4, B = K.body('cr_toolbox', { snd: 'metal' }), red = o.color || 0xb01a20;
      for (const x of [-w / 2 + 0.08, w / 2 - 0.08]) P.b(B, x, 0, 0, 0.1, 0.1, 0.1, 'rubber', 0x111214, 1);   // 車輪
      P.b(B, 0, 0.1, 0, w, 1.0, 0.6, 'paint', red, [w / 3, 0.25, 0.3]);
      const hs = [0.08, 0.08, 0.1, 0.1, 0.12, 0.16, 0.2];
      let y = 0.14;
      for (const hh of hs) {
        const D = K.body('cr_drawer', { stick: true, snd: 'metal' });
        P.b(D, 0, y, 0.3 - 0.012 + 0.006, w - 0.08, hh - 0.012, 0.024, 'paint', 0xc82228, [w / 4, hh, 0.024]);
        P.b(D, 0, y + hh - 0.03, 0.3 + 0.012, w - 0.3, 0.014, 0.02, 'chrome', 0xd8dce2, [w / 4, 0.014, 0.02]);
        y += hh;
      }
      P.b(B, 0, 1.1, 0, w + 0.04, 0.03, 0.64, 'rubber', 0x1a1b1e, [w / 3, 0.03, 0.32]);
      const L = K.body('cr_toolbox2', { snd: 'metal' });
      P.b(L, 0, 1.13, -0.05, w - 0.1, 0.5, 0.5, 'paint', red, [w / 3, 0.25, 0.25]);
      for (let k = 0; k < 3; k++) P.b(L, 0, 1.2 + k * 0.14, 0.2 + 0.006, w - 0.2, 0.11, 0.024, 'paint', 0xc82228, [w / 3, 0.11, 0.024]);
      const Tl = K.body('cr_wrench', { snd: 'metal' });
      for (let k = 0; k < 5; k++) P.b(Tl, -0.4 + k * 0.18, 1.63, 0, 0.04, 0.02, 0.3 - k * 0.03, 'chrome', 0xc4c8ce, 1);
    },
    // 作業台(木の天板・万力)+ うしろの壁に 穴あき板と 工具
    cr_bench(K, P, o) {
      const w = o.w || 2.2, B = K.body('cr_bench', { snd: 'wood' });
      for (const x of [-w / 2 + 0.06, w / 2 - 0.06]) for (const z of [-0.28, 0.28]) P.b(B, x, 0, z, 0.06, 0.86, 0.06, 'metal', 0x3a3c40, [0.06, 0.29, 0.06]);
      P.b(B, 0, 0.3, 0, w, 0.04, 0.6, 'metal', 0x3a3c40, [w / 4, 0.04, 0.3]);
      P.b(B, 0, 0.86, 0, w + 0.06, 0.06, 0.66, 'wood', 0x8a5e36, [w / 5, 0.06, 0.33]);
      const V = K.body('cr_vise', { snd: 'metal' }); P.b(V, w / 2 - 0.3, 0.92, 0.22, 0.18, 0.14, 0.22, 'paint', 0x2a4a7a, 1); P.b(V, w / 2 - 0.3, 1.06, 0.22, 0.1, 0.05, 0.3, 'metal', 0x6a6c70, 1);
      const Pg = K.body('cr_pegboard', { stick: true, snd: 'wood' });
      P.b(Pg, 0, 0.9, -0.3, w, 1.3, 0.03, 'wood', 0xb89a70, [w / 5, 0.3, 0.03]);
      for (let k = 0; k < 9; k++) {
        const T = K.body('cr_hangtool', { stick: true, snd: 'metal' }), x = -w / 2 + 0.2 + k * (w - 0.4) / 8;
        P.b(T, x, 1.3 + (k % 3) * 0.25, -0.28, 0.05, 0.28 - (k % 2) * 0.08, 0.04, k % 4 ? 'chrome' : 'paint', k % 4 ? 0xc4c8ce : 0xd03a20, 1);
      }
      const O = K.body('cr_oilcan', { snd: 'metal' }); for (let k = 0; k < 3; k++) P.b(O, -w / 2 + 0.25 + k * 0.2, 0.92, -0.05, 0.14, 0.24, 0.1, 'paint', [0x2a6a3a, 0xe0b020, 0x1f4f9a][k], 1);
    },
    // ドラム缶(8角に近い つつ+2本の 帯)
    cr_drum(K, P, o) {
      const D = K.body('cr_drum', { snd: 'barrel' }), r = 0.29, h = 0.88, c = o.color || 0x1f4f9a;
      P.b(D, 0, 0, 0, r * 2, h, r * 1.2, 'paint', c, [r, h / 3, r * 0.6]);
      for (const s of [-1, 1]) P.b(D, 0, 0, s * r * 0.8, r * 1.2, h, r * 0.4 + 0.012, 'paint', c, [r * 0.6, h / 3, r * 0.4]);
      for (const y of [0.28, 0.58]) P.b(D, 0, y, 0, r * 2 + 0.02, 0.03, r * 1.2 + 0.02, 'paint', 0x14325e, [r, 0.03, r * 0.6]);
      P.b(D, r * 0.4, h, 0.1, 0.08, 0.025, 0.08, 'metal', 0x8a8c90, 1);
    },
    // 寝かせた タイヤの 山(o.n 本・ずらして 積む)
    cr_tires(K, P, o) { const n = o.n || 4, r = o.r || 0.33; for (let k = 0; k < n; k++) flatTire(K, P, (k % 2) * 0.03 - 0.015, k * 0.24, (k % 3) * 0.02, r, 0.24); },
    // 立てた タイヤ1本(床に)
    cr_tire1(K, P, o) { tire(K, P, 0, 0, 1, 0.34, { n: 10, rim: o.rim || 0x9a9ea4, caliper: 0x3a3c40 }); },
    // 空気を入れる 機械(赤い タンク+黒い 管の 巻き)
    cr_comp(K, P, o) {
      const C = K.body('cr_comp', { snd: 'metal' });
      P.b(C, 0, 0, 0, 0.9, 0.08, 0.5, 'metal', 0x3a3c40, [0.45, 0.08, 0.5]);
      P.b(C, 0, 0.08, 0, 0.84, 0.42, 0.42, 'paint', 0xc0201a, [0.28, 0.21, 0.21]);
      P.b(C, -0.1, 0.5, 0, 0.4, 0.26, 0.3, 'metal', 0x2a2c30, [0.2, 0.26, 0.3]);
      P.b(C, 0.28, 0.5, 0.05, 0.12, 0.12, 0.12, 'chrome', 0xc4c8ce, 1);
      const R = K.body('cr_reel', { stick: true, snd: 'soft' });
      P.b(R, 0, 1.4, 0, 0.5, 0.5, 0.14, 'paint', 0xe0b020, [0.25, 0.25, 0.14]); P.b(R, 0, 1.5, 0.08, 0.3, 0.3, 0.04, 'rubber', 0x111214, 1);
      P.b(R, 0.23, 0.5, 0.0, 0.04, 0.92, 0.04, 'rubber', 0x111214, [0.04, 0.33, 0.04]);
      P.b(R, 0, 1.9, -0.06, 0.06, 0.1, 0.06, 'metal', 0x3a3c40, 1);
    },
    // 壁の 工具の 棚(金属の たな 4段+箱)
    cr_shelf(K, P, o) {
      const w = o.w || 1.8, h = 2.2, d = 0.5, F = K.body('cr_shelfframe', { snd: 'metal' });
      for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [-d / 2 + 0.03, d / 2 - 0.03]) P.b(F, x, 0, z, 0.05, h, 0.05, 'metal', 0x5a6068, [0.05, 0.37, 0.05]);
      const cols = [0x1f4f9a, 0xe0b020, 0xc0201a, 0x2a6a3a, 0x8a8c90];
      for (let k = 0; k < 4; k++) {
        const y = 0.12 + k * 0.56, S = K.body('cr_shelfboard', { stick: true, snd: 'metal' });
        P.b(S, 0, y, 0, w - 0.02, 0.03, d - 0.02, 'metal', 0x7a8088, [w / 4, 0.03, d / 2]);
        for (let m = 0; m < 4; m++) { const Bx = K.body('cr_bin', { snd: 'plastic' }); P.b(Bx, -w / 2 + 0.24 + m * (w - 0.4) / 3, y + 0.03, 0.02, 0.36, 0.22 + (m % 2) * 0.08, 0.38, 'plastic', cols[(k + m) % 5], [0.18, 0.15, 0.19]); }
      }
    },
    // 床の 黄色い線(数えない)
    cr_lines(K, P, o) {
      const L = K.body('cr_lines', { cnt: false }), w = o.w || 4, d = o.d || 6, t = 0.1;
      for (const s of [-1, 1]) { P.b(L, s * (w / 2 - t / 2), 0, 0, t, 0.006, d, 'paint', 0xe0b020, [t, 0.006, 0.5]); P.b(L, 0, 0, s * (d / 2 - t / 2), w - 2 * t, 0.006, t, 'paint', 0xe0b020, [0.5, 0.006, t]); }
    },
    // ---- タイヤ倉庫 ----
    // 3段の 棚(青い柱・オレンジの はり)に 寝かせた タイヤの 山。長い向きは x(o.w)
    cr_rack(K, P, o) {
      const w = o.w || 3.0, d = 1.0, lv = [0.12, 1.25, 2.38], H = 3.4, bays = Math.round(w / 1.5);
      for (let b = 0; b <= bays; b++) for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) { const U = K.body('cr_upright', { snd: 'metal' }); P.b(U, -w / 2 + b * w / bays + (b === 0 ? 0.05 : b === bays ? -0.05 : 0), 0, z, 0.08, H, 0.08, 'paint', 0x1f4f9a, [0.08, 0.42, 0.08]); }
      for (const y of lv) {
        const Bm = K.body('cr_beam', { stick: true, snd: 'metal' });
        for (const z of [-d / 2 + 0.05, d / 2 - 0.05]) P.b(Bm, 0, y, z, w - 0.18, 0.12, 0.06, 'paint', 0xe06a10, [0.5, 0.12, 0.06]);
        P.b(Bm, 0, y + 0.12, 0, w - 0.18, 0.03, d - 0.1 + 0.024, 'metal', 0x8a9098, [0.5, 0.03, 0.4]);
        const per = Math.max(2, Math.floor((w - 0.2) / 0.72));
        for (let m = 0; m < per; m++) { const n = y > 2 ? 2 : 3; for (let k = 0; k < n; k++) flatTire(K, P, -w / 2 + 0.1 + (m + 0.5) * (w - 0.2) / per, y + 0.15 + k * 0.24, 0, 0.32, 0.24, o.lo); }
      }
      const Lb = K.body('cr_racklabel', { stick: true }); P.b(Lb, -w / 2 + 0.4, lv[1] + 0.03, d / 2 - 0.02 + 0.012, 0.3, 0.07, 0.012, 'paper', 0xf2f2ee, 1);
    },
    // フォークリフト(黄色の 車体・黒い おもり・柱・つめの上に パレットと タイヤ)。前は +z
    cr_fork(K, P, o) {
      const B = K.body('cr_fork', { once: 'car_alarm', snd: 'car_crush' }), y = 0xe8b010;
      for (const x of [-0.5, 0.5]) for (const z of [-0.55, 0.55]) P.b(B, x, 0, z, 0.22, 0.44, 0.44, 'rubber', 0x141416, [0.22, 0.22, 0.22]);
      P.b(B, 0, 0.2, 0, 0.78, 0.5, 1.7, 'paint', y, [0.26, 0.25, 0.34]);
      P.b(B, 0, 0.7, -0.6, 0.98, 0.5, 0.5, 'paint', 0x5a5e66, [0.33, 0.25, 0.25]);   // おもり
      P.b(B, 0, 0.7, 0.1, 0.5, 0.36, 0.5, 'fabric', 0x3c3e44, [0.25, 0.18, 0.25]);    // いす
      for (const x of [-0.36, 0.36]) for (const z of [-0.3, 0.55]) P.b(B, x, 0.7, z, 0.05, 1.3, 0.05, 'metal', 0x2a2b2e, [0.05, 0.33, 0.05]);
      P.b(B, 0, 2.0, 0.12, 0.96, 0.05, 0.92, 'metal', 0x2a2b2e, [0.32, 0.05, 0.31]);   // 屋根
      P.b(B, 0, 0.7, 0.55 - 0.012, 0.3, 0.5, 0.05, 'metal', 0x2a2b2e, 1);
      P.b(B, 0, 0.95, 0.4, 0.3, 0.05, 0.1, 'plastic', 0x1a1b1e, 1);   // ハンドル
      const M = K.body('cr_mast', { stick: true, snd: 'metal' });
      for (const x of [-0.32, 0.32]) P.b(M, x, 0.2, 0.86, 0.1, 2.3, 0.1, 'metal', 0x3a3c40, [0.1, 0.38, 0.1]);
      P.b(M, 0, 2.5, 0.86, 0.74, 0.08, 0.1, 'metal', 0x3a3c40, [0.37, 0.08, 0.1]);
      P.b(M, 0, 0.2, 0.86, 0.54, 0.1, 0.1, 'metal', 0x3a3c40, [0.27, 0.1, 0.1]);
      for (const x of [-0.22, 0.22]) P.b(M, x, 0, 1.38, 0.1, 0.05, 1.0, 'metal', 0x2a2b2e, [0.1, 0.05, 0.5]);   // つめ
      const Pl = K.body('cr_pallet', { snd: 'wood' }); P.b(Pl, 0, 0.05, 1.4, 1.0, 0.12, 1.0, 'wood', 0xa07a4a, [0.33, 0.12, 0.33]);
      for (let k = 0; k < 2; k++) flatTire(K, P, 0, 0.17 + k * 0.24, 1.4, 0.32, 0.24);
      const W = K.body('cr_beacon', { stick: true }); P.b(W, 0, 2.05, -0.2, 0.1, 0.08, 0.1, 'led', 0xff9a20, 1);
    },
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
      for (let i = 0; i < 3; i++) { const G = K.body('cr_rail', { shatter: true, stick: true, snd: 'glass_big' }); P.b(G, -w / 2 + (i + 0.5) * pw, gy, d / 2 - 0.05, pw - 0.04, gh, 0.03, 'glass', 0xd4eaf4, [0.15, 0.15, 0.03]); }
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
      for (let i = 0; i < n; i++) { const G = K.body('cr_gwall', { shatter: true, stick: true, snd: 'glass_big' }); P.b(G, -w / 2 + (i + 0.5) * pw, 0.05, 0, pw - 0.05, h - 0.1, 0.024, 'glass', 0xd8eaf4, [0.15, 0.15, 0.024]); }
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
    // 床の じゅうたん(こい灰色+赤い ふち)。手前の 白い床を うめる
    cr_mat(K, P, o) {
      const M = K.body('cr_mat', { cnt: false, snd: 'soft' }), w = o.w, d = o.d, b = 0.12;
      P.b(M, 0, 0, 0, w - 2 * b, 0.03, d - 2 * b, 'carpet', 0x8c8780, [0.6, 0.03, 0.6]);   // 明るい グレー(画面の下が 暗く 沈まない)
      for (const s of [-1, 1]) { P.b(M, 0, 0, s * (d / 2 - b / 2), w, 0.03, b, 'carpet', 0x7a1018, [0.6, 0.03, b]); P.b(M, s * (w / 2 - b / 2), 0, 0, b, 0.03, d - 2 * b, 'carpet', 0x7a1018, [b, 0.03, 0.6]); }
    },
    // 案内の札(銀の台と柱+黒い板に 金と白の 字の帯)。前は +z
    cr_sign(K, P, o) {
      const S = K.body('cr_signpost', { snd: 'metal' });
      P.b(S, 0, 0, 0, 0.36, 0.03, 0.36, 'chrome', 0xd0d3d8, [0.18, 0.03, 0.18]);
      P.b(S, 0, 0.03, -0.02, 0.05, 0.86, 0.05, 'chrome', 0xd0d3d8, [0.05, 0.22, 0.05]);
      const B = K.body('cr_signboard', { stick: true, snd: 'plastic' }), y = 0.86;
      P.b(B, 0, y, -0.04, 0.62, 0.44, 0.04, 'plastic', 0x141518, [0.31, 0.22, 0.04]);
      P.b(B, 0, y + 0.44, -0.04, 0.64, 0.02, 0.05, 'chrome', 0xd0d3d8, [0.32, 0.02, 0.05]);
      P.b(B, 0, y + 0.33, -0.02, 0.4, 0.05, 0.024, 'gold', 0xd4a640, 1);
      for (let k = 0; k < 3; k++) P.b(B, -0.06 + (k % 2) * 0.03, y + 0.22 - k * 0.07, -0.02, 0.42 - k * 0.06, 0.025, 0.024, 'paper', 0xe8e8e8, 1);
      P.b(B, 0.2, y + 0.04, -0.02, 0.12, 0.05, 0.024, 'paint', 0xb3101c, 1);
    },
    // 植木ばち(葉は抽象的な緑の箱)
    cr_plant(K, P, o) {
      const B = K.body('cr_pot', { snd: 'ceramic_break' }); P.b(B, 0, 0, 0, 0.5, 0.55, 0.5, 'ceramic', 0x2a2a2e, [0.25, 0.275, 0.25]);
      const L = K.body('cr_leaves', { snd: 'soft' });
      for (const [x, y, z, s] of [[0, 0.55, 0, 0.3], [0, 0.85, 0, 0.42], [0.1, 1.27, 0.05, 0.32], [-0.08, 1.59, -0.04, 0.22]]) P.b(L, x, y, z, s, s, s, 'fabric', 0x2f6a3a, [s / 2, s / 2, s / 2]);
    },

    // ===== 洗車場(エリア4) =====
    // 洗車機の門(青い柱2本・上の はり・たての ブラシ2本・横の ブラシ・上の 光る板)。柱を 折ると 門ごと 倒れる
    cr_wash(K, P, o) {
      const w = o.w || 3.6, H = 3.3, F = K.body('cr_washframe', { snd: 'metal', landSnd: 'heavy_land' }), BL = 0x1f5fb0;
      for (const sx of [-1, 1]) { P.b(F, sx * w / 2, 0, 0, 0.3, 0.12, 0.9, 'metal', 0x2a2c30, [0.3, 0.12, 0.45]); P.b(F, sx * w / 2, 0.12, 0, 0.24, H - 0.12, 0.5, 'paint', BL, [0.24, 0.32, 0.25]); P.b(F, sx * (w / 2 + 0.125), 1.0, 0, 0.012, 1.4, 0.4, 'paint', 0xf0f0ee, [0.012, 0.35, 0.2]); }
      P.b(F, 0, H, 0, w + 0.24, 0.4, 0.6, 'paint', BL, [0.4, 0.4, 0.3]);
      P.b(F, 0, H + 0.12, 0.31, w, 0.16, 0.02, 'paint', 0xf0f0ee, [0.6, 0.16, 0.02]);
      const L = K.body('cr_washled', { stick: true, lamp: true }); for (let i = 0; i < 6; i++) P.b(L, -w / 2 + 0.4 + i * (w - 0.8) / 5, H + 0.06, 0.31, 0.3, 0.05, 0.02, 'led', [0x3fe0ff, 0x40ffb0, 0xffd040][i % 3], 1);
      for (const sx of [-1, 1]) {   // たての ブラシ(はりから つりさげ)
        const B = K.body('cr_brush', { stick: true, snd: 'soft', landSnd: 'soft' }), x = sx * (w / 2 - 0.62);
        P.b(B, x, 2.8, 0, 0.08, H - 2.8 + 0.012, 0.08, 'metal', 0x8a8c90, 1);
        P.b(B, x, 0.25, 0, 0.44, 2.55 + 0.012, 0.44, 'fabric', sx < 0 ? 0x1a3a7a : 0x7a1a3a, [0.44, 0.43, 0.44]);   // 中の 芯(すき間から 暗く 見える)
        for (let k = 0; k < 14; k++) {   // 毛の房: 細い 縦の 帯を 輪に 並べる(色を 3つに ばらす)
          const a = (k + 0.5) / 14 * Math.PI * 2, rr = 0.24, c = [sx < 0 ? 0x3a7ae0 : 0xe04a7a, sx < 0 ? 0x6aa4f4 : 0xf488aa, sx < 0 ? 0x2a5ab8 : 0xb83a62][k % 3];
          P.b(B, x + Math.cos(a) * rr, 0.25 + (k % 2) * 0.05, Math.sin(a) * rr, 0.07, 2.5 - (k % 2) * 0.05, 0.07, 'fabric', c, [0.07, 0.62, 0.07]);
        }
      }
      const T = K.body('cr_topbrush', { stick: true, snd: 'soft', landSnd: 'soft' });
      for (const x of [-0.8, 0.8]) P.b(T, x, 2.55, 0, 0.06, H - 2.55 + 0.012, 0.06, 'metal', 0x8a8c90, 1);
      P.b(T, 0, 2.2, 0, 2.2, 0.37, 0.32, 'fabric', 0x1a5a4a, [0.55, 0.37, 0.32]);   // 横の ブラシの 芯
      for (let k = 0; k < 10; k++) {   // 横に のびる 細い 毛の帯
        const a = (k + 0.5) / 10 * Math.PI * 2;
        P.b(T, 0, 2.38 + Math.sin(a) * 0.17 - 0.03, Math.cos(a) * 0.17, 2.3 - (k % 2) * 0.1, 0.06, 0.06, 'fabric', [0x40c0a0, 0x80e0c8, 0x2a9a80][k % 3], [0.58, 0.06, 0.06]);
      }
      P.b(T, 0, 2.55, 0, 2.2, 0.06, 0.08, 'metal', 0x8a8c90, [0.4, 0.06, 0.08]);
    },
    // 洗車の 薬の 棚(壁につく・3段・色とりどりの ボトル)
    cr_soapshelf(K, P, o) {
      const w = o.w || 2.4, d = 0.4, F = K.body('cr_soapshelf', { stick: true, snd: 'metal' });
      P.b(F, 0, 0, 0.02, w, 1.9, 0.04, 'metal', 0x6a7078, [w / 4, 0.5, 0.04]);
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.02), 0, d / 2, 0.04, 1.9, d, 'metal', 0x8a9098, [0.04, 0.5, d / 2]);
      const cols = [0x3fb8ff, 0xffd040, 0xff5a8a, 0x40d090, 0xff8a30, 0xb070ff];
      [0.0, 0.62, 1.24].forEach((y, r) => {
        P.b(F, 0, y + 0.1, d / 2, w - 0.06, 0.04, d - 0.04, 'metal', 0xa8aeb6, [w / 4, 0.04, d / 2]);
        const n = Math.round((w - 0.1) / 0.24);
        for (let i = 0; i < n; i++) { const B = K.body('bottle', { snd: 'bottle_break' }), x = -w / 2 + 0.05 + (i + 0.5) * (w - 0.1) / n, c = cols[(i + r * 2) % cols.length], t = (i + r) % 2; P.b(B, x, y + 0.14, d / 2, 0.14, t ? 0.32 : 0.24, 0.1, 'bottle', c, 1); P.b(B, x, y + 0.14 + (t ? 0.32 : 0.24), d / 2, 0.05, 0.07, 0.05, 'plastic', 0xf0ece2, 1); }
      });
    },
    // バケツと スポンジの カート
    cr_buckets(K, P, o) {
      const C = K.body('cr_bcart', { snd: 'metal' });
      P.b(C, 0, 0.1, 0, 1.0, 0.04, 0.55, 'metal', 0x8a9098, [0.25, 0.04, 0.275]);
      for (const [x, z] of [[-0.46, -0.24], [0.46, -0.24], [-0.46, 0.24], [0.46, 0.24]]) P.b(C, x, 0, z, 0.06, 0.1, 0.06, 'rubber', 0x1a1a1c, 1);
      for (let k = 0; k < 3; k++) { const B = K.body('cr_bucket', { snd: 'plastic' }), x = -0.3 + k * 0.3; for (let j = 0; j < 3 - k % 2; j++) P.b(B, x, 0.14 + j * 0.12, 0, 0.26, 0.12, 0.26, 'plastic', [0xff8a30, 0x3fb8ff, 0xffd040][(k + j) % 3], [0.13, 0.12, 0.13]); }
      const S = K.body('cr_sponge', { snd: 'soft' }); for (let j = 0; j < 4; j++) P.b(S, 0.36, 0.5 + j * 0.06, 0.15, 0.16, 0.06, 0.1, 'fabric', j % 2 ? 0xffd040 : 0x40d090, 1);
    },
    // 高圧の 洗う機械(黄色い箱・ホースの 巻き・ノズル)
    cr_washer(K, P, o) {
      const M = K.body('cr_washer', { snd: 'metal' });
      P.b(M, 0, 0, 0, 0.7, 1.1, 0.5, 'paint', 0xe0b020, [0.35, 0.275, 0.25]);
      P.b(M, 0, 0.75, 0.255, 0.4, 0.22, 0.012, 'screen', 0x40ff7a, 1);
      for (let i = 0; i < 3; i++) P.b(M, -0.18 + i * 0.18, 0.5, 0.26, 0.1, 0.1, 0.03, 'plastic', [0xd83a3a, 0x3a8ad8, 0x1a1a1c][i], 1);
      dskV(P, M, 0.4, 0.6, 0, 0.28, 0.1, 'rubber', 0x1a1a1c);   // 横に 巻いた ホース
      P.b(M, 0.46, 0.55, 0, 0.06, 0.1, 0.06, 'metal', 0x6a6e74, 1);
    },
    // ---- 洗車場の 小物(エリア4) ----
    // 三角コーン(オレンジ・白い 帯・黒い 台)
    cr_cone(K, P, o) {
      const C = K.body('cr_cone', { snd: 'plastic' });
      P.b(C, 0, 0, 0, 0.38, 0.04, 0.38, 'rubber', 0x1a1a1c, [0.19, 0.04, 0.19]);
      [[0.26, 0.16, 0xff6a10], [0.2, 0.12, 0xf0f0ee], [0.15, 0.14, 0xff6a10], [0.1, 0.1, 0xf0f0ee], [0.06, 0.1, 0xff6a10]].reduce((y, [w, h, c]) => { P.b(C, 0, y, 0, w, h, w, 'plastic', c, 1); return y + h; }, 0.04);
    },
    // 床の 水を 流す みぞ(銀の すのこ)
    cr_grate(K, P, o) {
      const w = o.w || 6.0, G = K.body('cr_grate', { snd: 'metal' });
      P.b(G, 0, 0, 0, w, 0.015, 0.3, 'metal', 0x3a3e44, [w / 6, 0.015, 0.3]);
      for (let i = 0; i < Math.round(w / 0.12); i++) P.b(G, -w / 2 + 0.06 + i * 0.12, 0.015, 0, 0.04, 0.008, 0.26, 'chrome', 0xb8bcc2, 1);
    },
    // タオルの 台(銀の 枠に 色の タオルを かける)
    cr_towels(K, P, o) {
      const F = K.body('cr_towelrack', { snd: 'metal' });
      for (const sx of [-1, 1]) { P.b(F, sx * 0.4, 0, 0, 0.04, 0.03, 0.4, 'chrome', 0xc0c3c8, 1); P.b(F, sx * 0.4, 0.03, 0, 0.03, 1.1, 0.03, 'chrome', 0xc0c3c8, [0.03, 0.37, 0.03]); }
      P.b(F, 0, 1.12, 0, 0.84, 0.03, 0.03, 'chrome', 0xc0c3c8, 1); P.b(F, 0, 0.75, 0, 0.84, 0.03, 0.03, 'chrome', 0xc0c3c8, 1);
      [[-0.22, 1.12, 0x3fb8ff], [0.05, 1.12, 0xffd040], [0.28, 1.12, 0xff5a8a], [-0.15, 0.75, 0x40d090], [0.2, 0.75, 0xf0f0ee]].forEach(([x, y, c]) => { const T = K.body('cr_towel', { stick: true, snd: 'soft' }); P.b(T, x, y - 0.4, 0, 0.2, 0.43, 0.05, 'fabric', c, [0.2, 0.22, 0.05]); });
    },
    // 壁の 薬の 箱(白い 箱・色の 窓・下に 口)
    cr_disp(K, P, o) {
      const D = K.body('cr_disp', { stick: true, snd: 'plastic' }), c = o.c || 0x3fb8ff;
      P.b(D, 0, 0, 0.11, 0.42, 0.62, 0.22, 'plastic', 0xf0f2f4, [0.21, 0.31, 0.22]);
      P.b(D, 0, 0.3, 0.225, 0.3, 0.2, 0.012, 'bottle', c, 1);
      P.b(D, 0, 0.06, 0.225, 0.12, 0.06, 0.03, 'chrome', 0xb8bcc2, 1);
      P.b(D, 0, 0.52, 0.225, 0.34, 0.05, 0.012, 'led', c, 1);
    },
    // 天井から さげた 矢印の 板(青い 板・白い 矢印)
    cr_hsign(K, P, o) {
      const top = o.top || 5.0, S = K.body('cr_hsign', { stick: true, snd: 'metal', landSnd: 'heavy_land' });
      for (const sx of [-1, 1]) P.b(S, sx * 0.6, top - 0.6, 0, 0.03, 0.6, 0.03, 'metal', 0x6a6e74, 1);
      P.b(S, 0, top - 1.0, 0, 1.5, 0.42, 0.05, 'paint', 0x1f5fb0, [0.5, 0.42, 0.05]);
      P.b(S, -0.1, top - 0.82, 0.03, 0.6, 0.06, 0.012, 'paint', 0xf0f0ee, 1);
      P.b(S, 0.24, top - 0.88, 0.03, 0.1, 0.18, 0.012, 'paint', 0xf0f0ee, 1); P.b(S, 0.32, top - 0.84, 0.03, 0.08, 0.1, 0.012, 'paint', 0xf0f0ee, 1);
    },
    // ---- カー用品の 売り場の 小物(エリア5) ----
    // 買い物かごの 山(赤い かご 4つ)
    cr_baskets(K, P, o) {
      for (let k = 0; k < 4; k++) { const B = K.body('cr_basket', { snd: 'plastic' }); P.b(B, 0, k * 0.1, 0, 0.5, 0.12, 0.34, 'plastic', k % 2 ? 0xc0202a : 0xd8303a, [0.25, 0.12, 0.34]); P.b(B, 0, k * 0.1 + 0.12, 0, 0.42, 0.012 + 0.012, 0.03, 'plastic', 0x1a1a1c, 1); }
    },
    // バッテリーの 山(黒い 箱・赤と 黒の 端子・上に 札)
    cr_battery(K, P, o) {
      const Pl = K.body('cr_bpallet', { snd: 'wood' }); P.b(Pl, 0, 0, 0, 0.9, 0.12, 0.7, 'wood', 0x8a6a40, [0.3, 0.12, 0.35]);
      [[-0.22, 0.12, -0.15], [0.22, 0.12, -0.15], [-0.22, 0.12, 0.17], [0.22, 0.12, 0.17], [0, 0.36, 0]].forEach(([x, y, z], k) => {
        const B = K.body('cr_batt', { snd: 'metal' });
        P.b(B, x, y, z, 0.38, 0.24, 0.28, 'plastic', 0x1a1a1c, [0.19, 0.24, 0.28]);
        P.b(B, x - 0.12, y + 0.24, z, 0.05, 0.04, 0.05, 'metal', 0xd83a2a, 1); P.b(B, x + 0.12, y + 0.24, z, 0.05, 0.04, 0.05, 'metal', 0x6a6e74, 1);
        P.b(B, x, y + 0.08, z + 0.145, 0.24, 0.08, 0.012, 'paper', k % 2 ? 0xe0b020 : 0x3fb8ff, 1);
      });
    },
    // 小物の 棚(4段・ワイパーの 箱・かおりの びん・小さい 箱)
    cr_accshelf(K, P, o) {
      const w = o.w || 1.6, d = 0.4, F = K.body('cr_accshelf', { stick: true, snd: 'metal' });
      P.b(F, 0, 0, 0.02, w, 2.0, 0.04, 'metal', 0x2a3a5a, [w / 3, 0.5, 0.04]);
      for (const sx of [-1, 1]) P.b(F, sx * (w / 2 - 0.02), 0, d / 2, 0.04, 2.0, d, 'metal', 0x8a9098, [0.04, 0.5, d / 2]);
      const cols = [0x1f5fb0, 0xd83a2a, 0xe0b020, 0x2a8a4a, 0xf0ece2, 0x8a3ad0];
      [0.1, 0.58, 1.06, 1.54].forEach((y, r) => {
        P.b(F, 0, y, d / 2, w - 0.06, 0.03, d - 0.04, 'metal', 0xa8aeb6, [w / 3, 0.03, d / 2]);
        const n = Math.round((w - 0.1) / 0.2);
        for (let i = 0; i < n; i++) { const B = K.body('cr_acc', { snd: r % 2 ? 'plastic' : 'paper' }), x = -w / 2 + 0.05 + (i + 0.5) * (w - 0.1) / n, c = cols[(i + r) % cols.length], hh = r === 3 ? 0.38 : r === 1 ? 0.16 : 0.26; P.b(B, x, y + 0.03, d / 2 + 0.02, 0.15, hh, r === 3 ? 0.05 : 0.14, r === 1 ? 'bottle' : 'paper', c, 1); }
      });
    },
    // 床マットの 見本の 台(銀の 台に 黒い マットを 4枚 立てる)
    cr_matstand(K, P, o) {
      const F = K.body('cr_matstand', { snd: 'metal' });
      P.b(F, 0, 0, 0, 0.9, 0.06, 0.6, 'metal', 0x8a9098, [0.3, 0.06, 0.3]);
      [[-0.21, 0x1a1a1c, 0xd83a2a], [-0.07, 0x2a2a2e, 0xc8ccd4], [0.07, 0x1a1a1c, 0x1f5fb0], [0.21, 0x3a2a20, 0xd4a640]].forEach(([z, c, e]) => { const M = K.body('cr_carmat', { snd: 'soft' }); P.b(M, 0, 0.06, z, 0.7, 0.9, 0.04, 'rubber', c, [0.35, 0.45, 0.04]); P.b(M, 0, 0.06, z, 0.72, 0.05, 0.05, 'fabric', e, 1); P.b(M, 0, 0.91, z, 0.72, 0.05, 0.05, 'fabric', e, 1); });
    },
    // 値段の 札の 台(字は 書かない・黄色い 板に 赤い 帯)
    cr_pricesign(K, P, o) {
      const S = K.body('cr_pricesign', { snd: 'metal' });
      P.b(S, 0, 0, 0, 0.34, 0.03, 0.26, 'metal', 0x2a2b2e, 1);
      P.b(S, 0, 0.03, 0, 0.03, 1.0, 0.03, 'metal', 0x2a2b2e, [0.03, 0.33, 0.03]);
      P.b(S, 0, 1.0, 0, 0.5, 0.36, 0.03, 'plastic', 0xffd840, [0.25, 0.18, 0.03]);
      P.b(S, 0, 1.24, 0.02, 0.44, 0.08, 0.012, 'paper', 0xd83a2a, 1); P.b(S, 0, 1.06, 0.02, 0.3, 0.1, 0.012, 'paper', 0x1a1a1c, 1);
    },
    // 壁の 光る 看板(色の 帯の 列・字なし)
    cr_lsign(K, P, o) {
      const w = o.w || 2.8, L = K.body('cr_lsign', { stick: true, lamp: true, snd: 'neon' });
      P.b(L, 0, 0, 0.04, w, 0.5, 0.08, 'metal', 0x1a1a1c, [w / 4, 0.5, 0.08]);
      [0xd83a2a, 0xe0b020, 0x1f5fb0, 0x2a8a4a].forEach((c, i) => P.b(L, -w / 2 + 0.15 + (i + 0.5) * (w - 0.3) / 4, 0.08, 0.09, (w - 0.3) / 4 - 0.08, 0.34, 0.02, 'neon', c, [0.3, 0.34, 0.02]));
    },
    // 有孔ボード(ワイパーの 袋を つるす)
    cr_pegboard(K, P, o) {
      const w = o.w || 1.6, F = K.body('cr_pegboard', { stick: true, snd: 'wood' });
      P.b(F, 0, 0, 0.015, w, 1.4, 0.03, 'wood', 0xc8b088, [w / 3, 0.35, 0.03]);
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
        const B = K.body('cr_wiper', { stick: true, snd: 'plastic' }), x = -w / 2 + 0.17 + i * (w - 0.34) / 4, y = 0.12 + j * 0.44;
        P.b(B, x, y + 0.3, 0.05, 0.02, 0.06, 0.08, 'metal', 0x6a6e74, 1);
        P.b(B, x, y, 0.06, 0.2, 0.32, 0.03, 'plastic', [0x1f5fb0, 0xd83a2a, 0x1a1a1c, 0xe0b020][(i + j) % 4], 1);
        P.b(B, x, y + 0.04, 0.08, 0.04, 0.24, 0.012, 'rubber', 0x1a1a1c, 1);
      }
    },
    // ===== カー用品の 売り場(エリア5) =====
    // オイル缶の ピラミッド(木の台の上に 5段・1缶ずつ 落ちる)
    cr_canpyr(K, P, o) {
      const Pl = K.body('cr_pallet', { cnt: false }); P.b(Pl, 0, 0, 0, 1.4, 0.14, 1.4, 'wood', 0x8a6a40, [0.35, 0.14, 0.35]);
      const cols = [0xd83a2a, 0x1f5fb0, 0xe0b020, 0x2a8a4a, 0x1a1a1c];
      let y = 0.14;
      [5, 4, 3, 2, 1].forEach((m, k) => {
        for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
          const C = K.body('cr_can', { snd: 'metal' }), x = (i - (m - 1) / 2) * 0.26, z = (j - (m - 1) / 2) * 0.26, c = cols[(i + j + k) % cols.length];
          P.b(C, x, y, z, 0.24, 0.3, 0.24, 'paint', c, 1);
          P.b(C, x, y + 0.1, z + 0.121, 0.18, 0.1, 0.004, 'paper', 0xf0ece2, 1);
          P.b(C, x, y + 0.27, z, 0.25, 0.03, 0.25, 'chrome', 0xe8ecf0, 1);   // 上の ふちの 明るい輪(缶に 見えるように)
        }
        y += 0.3;
      });
    },
    // ホイールの 壁(銀の ホイールを 3×3。黒い ゴムの わく・まん中の 金具)
    cr_wheelwall(K, P, o) {
      const F = K.body('cr_wwall', { stick: true, snd: 'metal' }), w = 2.7;
      P.b(F, 0, 0, 0.02, w + 0.2, 2.7, 0.04, 'metal', 0x2a2c30, [0.48, 0.45, 0.04]);
      const rims = [0xdde1e6, 0x2a2b2e, 0xd4a640, 0xc8ccd4, 0x8a2a2a];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
        const W = K.body('cr_wwheel', { stick: true, snd: 'metal' }), x = (i - 1) * 0.9, cy = 0.45 + j * 0.9;
        dskV(P, W, x, cy, 0.09, 0.4, 0.1, 'rubber', 0x1a1a1c);
        dskV(P, W, x, cy, 0.15, 0.3, 0.04, 'chrome', rims[(i + j * 2) % rims.length]);
        for (const [dx, dy] of [[0, 0.17], [0.16, 0.05], [-0.16, 0.05], [0.1, -0.14], [-0.1, -0.14]]) P.b(W, x + dx - 0.025, cy + dy - 0.06, 0.18, 0.05, 0.12, 0.02, 'chrome', 0xf0f2f6, 1);
        P.b(W, x - 0.05, cy - 0.05, 0.19, 0.1, 0.1, 0.02, 'gold', 0xd4a640, 1);
      }
    },
    // 部品の ガラスケース(低い・ガラスの 天板とまわり・中に 点火プラグ・ブレーキの 円盤・小さい 箱)
    cr_pcase(K, P, o) {
      const w = o.w || 1.6, d = 0.6, F = K.body('cr_pcase');
      P.b(F, 0, 0, 0, w, 0.7, d, 'paint', 0x1a1a1c, [w / 4, 0.35, 0.3]);
      const G = K.body('cr_pglass', { shatter: true, stick: true, snd: 'glass_big' }), y = 0.7, hg = 0.36;
      P.b(G, 0, y, d / 2 - 0.01, w, hg, 0.02, 'glass', 0xe0f0f6, [0.16, 0.12, 0.02]);
      P.b(G, 0, y, -d / 2 + 0.01, w, hg, 0.02, 'glass', 0xe0f0f6, [0.16, 0.12, 0.02]);
      for (const sx of [-1, 1]) P.b(G, sx * (w / 2 - 0.01), y, 0, 0.02, hg, d - 0.04, 'glass', 0xe0f0f6, [0.02, 0.12, 0.14]);
      P.b(G, 0, y + hg, 0, w, 0.02, d, 'glass', 0xe0f0f6, [0.16, 0.02, 0.15]);
      for (let i = 0; i < 4; i++) { const D = K.body('cr_rotor', { snd: 'metal' }), x = -w / 2 + 0.22 + i * (w - 0.44) / 3; dsk(P, D, x, y, -0.05, 0.13, 0.04, 'chrome', i % 2 ? 0xc8ccd4 : 0xb8302a, 1); P.b(D, x, y + 0.04, -0.05, 0.08, 0.04, 0.08, 'metal', 0x4a4e54, 1); }
      for (let i = 0; i < 5; i++) { const S = K.body('cr_plug', { snd: 'ceramic_break' }), x = -w / 2 + 0.2 + i * (w - 0.4) / 4; P.b(S, x, y, 0.18, 0.05, 0.12, 0.05, 'ceramic', 0xf0ece2, 1); P.b(S, x, y + 0.12, 0.18, 0.03, 0.05, 0.03, 'metal', 0x8a8c90, 1); }
    },
  },
  areas: [
    // エリア1: 夕方の ショールーム。▼は まん中の 赤い車
    { time: 32,   // 採点11回目: slow で 32〜34秒 かかって 長すぎたので、奥の ホイールの台を 数えない物にし 車の ▼を 0.55→0.35 に。46→30秒(slow で 17〜20秒)
      goal: { pct: 0.26, text: 'ショールームを こわせ', target: '車', items: 0.66 },   // 見える物が 3個なので 2個で 次へ(0.67 だと 3個に なる)
      room: { x0: -3.4, x1: 3.4, zf: 0.9, zb: -9.6, h: 4.6, wall: 0xe8e6e2, baseColor: 0x3a3a3e, skip: ['B'],
        windowsL: [[-8.6, -5.4], [-4.6, -1.4]], winY: [0.15, 4.0], glass: 0xd8e8f2,
        floor: { mat: 'marble', colors: [0xe2e2e4, 0xc9cace], tile: 1.0 },
        pillarX: [-3.0, 3.0], pillarZ: [-0.4, -9.0], pillarColor: 0xf0efec, pillarMat: 'plaster', pillarSize: 0.42,
        beamColor: 0xdedcd8, ceilColor: 0xf2f1ee, lampX: [-1.6, 1.6], lampZ: [-1.6, -8.2], lampColor: 0xfff8ec },
      items: [
        ['cr_turn', 0, -5.3, 0, { r: 2.2, free: true }],
        ['cr_car', 0, -5.3, 0, { y: 0.12, color: 0xb3101c, leather: 0x8a4a26, rim: 0xdde1e6, caliper: 0xd4a640, hpk: 0.8, target: 0.35 }],
        ['cr_rig', 0, -5.3, 0, { w: 4.4, d: 2.6, y0: 3.4, rods: [-0.3, 0.3], free: true }],
        ['cr_mat', 1.1, -1.75, 0, { w: 2.8, d: 2.3, free: true }],
        ['cr_tires', 2.85, -5.2, 0, { n: 3, r: 0.3 }], ['cr_tires', 2.8, -6.0, 0, { n: 2, r: 0.3 }],   // 新品の タイヤは 右の奥へ(手前で 車を ふさがない)
        ['cr_wheel', 1.75, -3.95, 2, { rim: 0xdde1e6, caliper: 0xd4a640 }],
        ['cr_sign', -2.75, -2.9, 0],
        ['cr_pendant', -0.2, -3.3, 0, { w: 2.0, y0: 3.0 }], ['cr_pendant', 0, -8.4, 0, { w: 2.2, y0: 3.3, free: true }],
        ['cr_desk', -1.55, -1.7, 0, { l: 1.6 }],
        ['cr_brochure', 2.85, -1.5, 3],
        ['cr_wheel', 2.5, -2.9, 2, { caliper: 0xc0202a }],
        ['cr_wheel', -2.6, -8.2, 0, { rim: 0x2a2b2e, caliper: 0xd4a640, free: true }],   // 奥で 弾が とどきにくいので 数えない
        ['cr_sofa', 2.45, -7.6, 3, { w: 1.6 }],
        ['cr_plant', 2.9, -4.3, 0], ['cr_plant', -2.9, -6.6, 0],
      ] },
    // エリア2: 奥の壁が はじけて 整備工場。▼は リフトの上の 車と 工具の たな
    { time: 25, camera: { pos: [0.5, 1.85, -9.2], look: [-0.2, 1.25, -17.5] }, moveTime: 1.8,
      spot: { pos: [0.4, 4.6, -12.0], target: [0, 0.8, -15.0], power: 80 },
      hint: '整備工場だ! エンジンと 部品台を こわせ',
      goal: { pct: 0.26, text: '整備工場を こわせ', target: 'エンジンと部品' },
      wall: { x: 0, z: -9.75, w: 6.8, h: 4.85, color: 0xdedcd8 },
      room: { x0: -3.4, x1: 3.4, zf: -9.6, zb: -19.6, h: 5.0, wall: 0x8a9096, wallMat: 'concrete', baseColor: 0x2a2c30, skip: ['R', 'B'],
        floor: { mat: 'concrete', colors: [0x8a8c8e, 0x828486], tile: 1.2 },
        windowsL: [[-17.8, -15.2], [-14.2, -11.6]], winY: [2.6, 4.4], glass: 0xc8d8e4,
        pillarX: [-3.0], pillarZ: [-12.6, -19.0], pillarMat: 'concrete', pillarColor: 0x9a9ca0, pillarSize: 0.4,
        beamColor: 0x7a7e84, ceilColor: 0x6a6e74, lampX: [-1.4, 1.4], lampZ: [-11.4, -14.8, -18.0], lampColor: 0xe8f4ff },
      items: [
        ['cr_lines', 0, -15.0, 0, { w: 4.2, d: 5.6 }],
        ['cr_lift', 0, -15.0, 0, { lift: 0.42 }],
        ['cr_engine', 0, -15.0, 0, { target: 0.45 }],
        ['cr_parts', 1.0, -17.2, 0, { target: 0.4 }],
        ['cr_tools', 2.6, -16.9, 0],
        ['cr_bench', 0, -18.7, 0, { w: 2.6, free: true }],
        ['cr_shelf', -3.05, -16.8, 1, { w: 1.8 }],
        ['cr_comp', -2.9, -12.0, 1],
        ['cr_tires', 2.6, -11.0, 0, { n: 5 }], ['cr_tires', 2.75, -11.75, 0, { n: 3 }], ['cr_tires', -2.6, -14.0, 0, { n: 4 }],
        ['cr_tire1', 1.75, -12.6, 2, { free: true }], ['cr_tire1', -1.75, -17.5, 0, { free: true }],
        ['cr_drum', 2.4, -19.0, 0, { free: true }], ['cr_drum', 3.0, -18.8, 0, { color: 0xc0201a, free: true }],
      ] },
    // エリア3: 右を向くと タイヤ倉庫。▼は 手前の 棚2つと フォークリフト
    { time: 26, camera: { pos: [2.3, 1.85, -14.6], look: [12.5, 1.55, -14.6] }, moveTime: 2.0,
      spot: { pos: [6.0, 4.6, -14.6], target: [8.5, 0.5, -14.6], power: 185,
        points: [{ pos: [9.0, 3.8, -14.2], color: '#fff0dc', power: 22, distance: 12 }] },   // 倉庫は 暗いので 明るく
      hint: 'タイヤ倉庫だ! まん中の 棚ごと くずせ',
      goal: { pct: 0.28, text: 'タイヤ倉庫を こわせ', target: '棚とフォークリフト', items: 0.75 },   // 採点11回目: 奥の タイヤの山は 弾が とどきにくいので 4個中 3個で 次へ
      wall: { x: 3.55, z: -14.6, rot: 1, w: 9.8, h: 5.25, color: 0x8a9096, mat: 'concrete' },
      room: { x0: 3.4, x1: 13.0, zf: -9.6, zb: -19.6, h: 5.0, wall: 0x7a6e60, wallMat: 'concrete', baseColor: 0x2a2620, skip: ['L'],
        floor: { mat: 'concrete', colors: [0x7a7a78, 0x727270], tile: 1.4 },
        windowsR: [[-18.4, -15.6], [-13.6, -10.8]], winY: [3.0, 4.6], glass: 0xc8d8e4,
        pillarX: [8.2], pillarZ: [-10.2, -19.0], pillarMat: 'concrete', pillarColor: 0x9a9ca0, pillarSize: 0.4,
        beamColor: 0x6a5e50, ceilColor: 0x5a5048, lampX: [6.0, 10.4], lampZ: [-12.2, -17.0], lampColor: 0xfff0d8 },
      items: [
        ['cr_rack', 9.0, -14.6, 3, { w: 3.0, target: 0.3 }],   // ▼は まん中の 棚(縦長の画面でも 見える)
        ['cr_rack', 9.0, -11.3, 3, { w: 2.6, free: true, lo: true }], ['cr_rack', 9.0, -17.9, 3, { w: 2.6, free: true, lo: true }],
        ['cr_rack', 12.3, -12.2, 3, { w: 3.0, free: true, lo: true }], ['cr_rack', 12.3, -17.0, 3, { w: 3.0, free: true, lo: true }],
        ['cr_fork', 6.6, -14.0, 0, { target: 0.45 }],
        ['cr_tires', 5.0, -11.0, 0, { n: 5 }], ['cr_tires', 5.7, -10.8, 0, { n: 4 }], ['cr_tires', 4.6, -18.4, 0, { n: 6 }],
        ['cr_tires', 10.7, -14.2, 0, { n: 6 }], ['cr_tires', 10.75, -15.0, 0, { n: 4 }],
        ['cr_drum', 7.45, -18.9, 0], ['cr_drum', 6.85, -18.9, 0, { color: 0x2a6a3a }],
      ] },
    // エリア4: ふり返ると 整備工場の 奥の壁が はじけて 洗車場。▼は 洗車機の門と 薬の棚
    { time: 19, camera: { pos: [0, 1.75, -19.2], look: [0, 1.3, -26.2] }, moveTime: 2.0,
      spot: { pos: [0, 4.6, -21.0], target: [0, 0.8, -24.0], power: 90, angle: 1.0 },
      hint: '洗車場だ! ブラシの門を たおせ',
      goal: { pct: 0.26, text: '洗車場を こわせ', target: '洗車機と 薬の棚' },
      wall: { x: 0, z: -19.75, w: 6.8, h: 5.25, color: 0x8a9096, mat: 'concrete' },
      room: { x0: -3.4, x1: 3.4, zf: -19.6, zb: -26.2, h: 5.0, wall: 0xd8e0e8, baseColor: 0x3a4048, skip: ['L'],
        floor: { mat: 'marble', colors: [0x8a98a8, 0x7a8898], tile: 1.7 },
        pillarX: [2.9], pillarZ: [-25.5], pillarMat: 'concrete', pillarColor: 0xc8d0d8, pillarSize: 0.4,
        beamColor: 0xa8b0b8, ceilColor: 0xb8c0c8, lampX: [-1.4, 1.4], lampZ: [-22.0, -25.0], lampColor: 0xeef6ff },
      items: [
        ['cr_wash', 0, -24.5, 0, { w: 3.2, target: 0.55 }],
        ['cr_soapshelf', 0, -26.2, 0, { w: 2.4, target: 0.45 }],
        ['cr_buckets', -2.3, -21.6, 0], ['cr_washer', 2.3, -21.4, 3],
        ['cr_tires', 2.05, -25.6, 0, { n: 4 }],   // 奥の物は 画面に 入る所へ(数える物を ふやす)
        ['cr_drum', -2.45, -25.85, 0, { color: 0x2a8a4a }], ['cr_drum', -2.7, -24.7, 0],
        ['cr_grate', 0, -22.0, 0, { w: 6.6, free: true }],
        ['cr_cone', -0.5, -22.5, 0], ['cr_cone', 0.55, -22.65, 0],
        ['cr_drum', -1.15, -23.25, 0, { color: 0x2a8a4a }], ['cr_drum', 1.2, -23.35, 0, { color: 0xc0201a }],
        ['cr_buckets', 0.95, -21.95, 0], ['cr_tires', -1.0, -21.95, 0, { n: 3 }],
        ['cr_towels', -1.85, -25.05, 0],
        ['cr_buckets', 2.2, -23.5, 0], ['cr_cone', -2.0, -23.1, 0],   // 採点12回目: 速い人で 5.0秒だったので 数える物を 2つ
        ['cr_disp', -2.0, -26.2, 0, { y: 1.1, c: 0x3fb8ff }], ['cr_disp', 2.05, -26.2, 0, { y: 1.1, c: 0xff5a8a }],
        ['cr_hsign', 0, -22.4, 0, { top: 5.0 }],
      ] },
    // エリア5: 左を向くと カー用品の 売り場(さいご)。▼は オイル缶の ピラミッドと ホイールの壁
    { time: 17, camera: { pos: [-2.9, 1.7, -22.8], look: [-11.0, 1.3, -22.8] }, moveTime: 2.0,
      spot: { pos: [-5.0, 4.6, -22.8], target: [-8.0, 0.6, -22.8], power: 95, angle: 1.0 },
      hint: 'カー用品の 売り場だ! 缶の山と ホイールを くずせ',
      goal: { pct: 0.26, text: '売り場を こわせ', target: '缶の山と ホイールの壁' },
      wall: { x: -3.55, z: -22.8, rot: 1, w: 6.4, h: 5.25, color: 0xd8e0e8 },
      room: { x0: -11.0, x1: -3.4, zf: -19.6, zb: -26.2, h: 5.0, wall: 0xe8e2d8, baseColor: 0x3a3a3e, skip: ['R'], front: true,
        floor: { mat: 'marble', colors: [0xe2e2e4, 0xc9cace], tile: 1.7 },
        pillarX: [-10.4], pillarZ: [-25.5], pillarColor: 0xf0efec, pillarMat: 'plaster', pillarSize: 0.42,
        beamColor: 0xdedcd8, ceilColor: 0xf2f1ee, lampX: [-5.6, -8.8], lampZ: [-22.8], lampColor: 0xfff8ec },
      items: [
        ['cr_canpyr', -6.4, -22.8, 0, { target: 0.3 }],
        ['cr_wheelwall', -11.0, -22.8, 1, { y: 0.3, target: 0.3 }],
        ['cr_pcase', -9.2, -20.6, 0, { w: 1.4 }],
        ['cr_tires', -9.4, -24.6, 0, { n: 5 }], ['cr_tires', -8.6, -25.3, 0, { n: 3 }],
        ['cr_accshelf', -11.0, -20.55, 1, { w: 1.6 }],
        ['cr_pegboard', -11.0, -25.25, 1, { y: 0.7, w: 1.5 }],
        ['cr_lsign', -11.0, -22.8, 1, { y: 3.35, w: 2.8 }],
        ['cr_baskets', -5.3, -21.55, 0], ['cr_battery', -5.3, -24.0, 1],
        ['cr_matstand', -7.9, -20.4, 1], ['cr_pricesign', -6.3, -24.25, 1],
      ] },
  ],
};
