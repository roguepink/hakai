// 9面「高級車のショールーム」(v2)。夕方の大きなガラス窓・つやのある大理石の床・オリジナルの形の高級スポーツカー4台。
//   少し高い所から見下ろす: 手前に赤いクーペ(正面を こちらに・右の横腹が見える)→ まん中の回転台に黄色いウェッジ(横向き)
//   → 奥の黒い台に 白と黒の2台(正面を こちらに)→ いちばん奥に 夕焼けの光る壁
//   車は実在の車種に似せない(低く長い くさび形・段々に箱を重ねて曲面らしく)。物の名前は cr_ で始める
const lerp = (pts, t) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, ya] = pts[i - 1], [b, yb] = pts[i]; return ya + (yb - ya) * (t - a) / (b - a); }
  return pts[pts.length - 1][1];
};
// 車の形(t = 0 が後ろ、1 が前。数字は 高さ m)
//   hood: ボンネット・トランクの上の高さ(前に向かって低く)/ roof: 屋根(後ろへ なだらかに下がる)
//   cpil: ここより後ろの窓は 横が塗装(太い後ろの柱)/ ws: ここより前は 前のガラス / fo, ro: 前・後ろのはみ出し / R: タイヤの半径
const STYLE = {
  gt: { hood: [[0, 0.68], [0.04, 0.79], [0.12, 0.83], [0.36, 0.85], [0.6, 0.83], [0.7, 0.78], [0.88, 0.67], [1, 0.55]],
    roof: [[0.12, 0.83], [0.2, 0.93], [0.32, 1.08], [0.43, 1.16], [0.52, 1.16], [0.59, 1.06], [0.67, 0.82]],
    cpil: 0.29, ws: 0.54, fo: 0.98, ro: 0.86, clear: 0.12, wing: false },
  wedge: { hood: [[0, 0.78], [0.05, 0.85], [0.25, 0.85], [0.46, 0.83], [0.56, 0.75], [0.8, 0.62], [1, 0.47]],
    roof: [[0.2, 0.85], [0.28, 0.99], [0.36, 1.08], [0.46, 1.1], [0.52, 1.03], [0.64, 0.76]],
    cpil: 0.32, ws: 0.49, fo: 1.0, ro: 0.92, clear: 0.1, wing: true, intake: true },
};
const DARK = 0x0d0e10, CHROME = 0xd8dce2;
const cy = (h) => (h > 0.42 ? h / 2 : h);   // 高い所は 上下2つに切る

// タイヤ1本(黒いゴムの輪+銀のホイール)。xc = 横の中心、az = 車軸の前後、sx = 外側の向き
//   見えない側(fine = false)は 粗く作る(かたまりを へらす)
function wheel(K, P, xc, az, sx, rim, cap, fine) {
  const T = K.body('cr_tire', { snd: 'car_crush' }), c = fine ? 0.1 : 0.175, nn = fine ? 7 : 4, half = nn * c / 2;
  for (let i = 0; i < nn; i++) for (let j = 0; j < nn; j++) {
    const dz = (i + 0.5) * c - half, dy = (j + 0.5) * c - half, r = Math.hypot(dz, dy);
    if (r > half + 0.01) continue;
    if (r > half * 0.82) { P.b(T, xc, j * c, az + dz, 0.25, c, c, 'rubber', 0x111113, 1); continue; }
    // ホイール: まん中は ふた、まわりは 5本スポークの銀(すき間は暗い)
    const a = Math.atan2(dy, dz), col = !fine ? rim : r < 0.06 ? cap : (Math.cos(5 * a + 0.6) > -0.35 ? rim : 0x2a2c30);
    P.b(T, xc - sx * 0.015, j * c, az + dz, 0.22, c, c, 'paint', col, 1);   // 銀は つやのある塗装で(鏡の金属は ここでは暗く見える)
  }
}

// 車1台。正面が +z。o: { L, W, style, color, roof(屋根の色), glass, rim, cap }
function car(K, P, o) {
  const S = STYLE[o.style || 'gt'], L = o.L || 4.6, W = o.W || 2.0, col = o.color, roofCol = o.roof || col;
  const R = 0.35, fw = 0.27, n = Math.round(L / 0.18), ds = L / n;
  const zf = L / 2 - S.fo, zr = -L / 2 + S.ro, rf = S.roof[0][0], rb = S.roof[S.roof.length - 1][0];
  const C = K.body('cr_car', { once: 'car_alarm', snd: 'car_crush' });
  const G = K.body('cr_carglass', { shatter: true, snd: 'glass_big' });
  const TR = K.body('cr_trim', { stick: true });
  const RF = K.body('cr_roof', { snd: 'car_crush' });   // 屋根(ガラスを割ると 支えがなくなって 中へ落ちる)
  const tint = o.glass || 0x1a2532;   // 濃い色のガラス(すけない・つやのある黒)
  let handle = false, mirror = false;
  for (let k = 0; k < n; k++) {
    const zc = -L / 2 + (k + 0.5) * ds, t = (zc + L / 2) / L, hc = lerp(S.hood, t);
    const df = Math.abs(zc - zf), dr = Math.abs(zc - zr), dzw = Math.min(df, dr), inW = dzw < R + 0.06;
    const end = k === 0 || k === n - 1, yb = end ? S.clear + 0.09 : S.clear;
    // 上から見た幅: 前後の角を丸く・ドアの所は少し細く(フェンダーが張り出して見える)
    let w = W;
    if (end) w = W - 0.2; else if (k === 1 || k === n - 2) w = W - 0.08; else if (!inW && dzw > R + 0.25) w = W - 0.05;
    // 肩の線(横の高さ)。タイヤの上は 盛り上がる(前は フェンダーのこぶ、後ろは 張り出した腰)
    const bump = inW ? (zc > 0 ? 0.05 : 0.065) * Math.cos(Math.min(1, dzw / (R + 0.06)) * Math.PI / 2) : 0;
    const arch = inW ? R + Math.sqrt(Math.max(0, (R + 0.07) ** 2 - dzw * dzw)) : 0;
    let sh = hc + 0.035 + bump; if (inW) sh = Math.max(sh, 2 * R + 0.15 - 0.25 * dzw);   // タイヤの上は 丸いこぶ(となりと つながる高さ)
    const gr = t > rf && t < rb ? lerp(S.roof, t) : 0, glassOn = gr - sh > 0.1, top = glassOn ? sh : hc;
    // 外側の列(フェンダー・ドア)
    for (const sx of [-1, 1]) {
      const xo = sx * (w / 2 - fw / 2);
      if (inW) P.b(C, xo, arch, zc, fw, sh - arch, ds, 'paint', col, [fw, cy(sh - arch), ds]);
      else if (end) P.b(C, xo, yb, zc, fw, sh - yb, ds, 'paint', col, [fw, cy(sh - yb), ds]);
      else {
        P.b(C, xo, yb, zc, fw, 0.1, ds, 'plastic', DARK, [fw, 0.1, ds]);   // 黒いすそ
        const air = S.intake && zc > zr + R + 0.1 && zc < zr + R + 0.6;   // 後ろのタイヤの前の 空気の取り入れ口
        if (air) {
          P.b(C, xo, yb + 0.1, zc, fw, 0.16, ds, 'paint', col, [fw, 0.16, ds]);
          P.b(C, xo, yb + 0.26, zc, fw, sh - 0.13 - yb - 0.26, ds, 'plastic', DARK, [fw, sh - 0.13 - yb - 0.26, ds]);
          P.b(C, xo, sh - 0.13, zc, fw, 0.13, ds, 'paint', col, [fw, 0.13, ds]);
        } else P.b(C, xo, yb + 0.1, zc, fw, sh - yb - 0.1, ds, 'paint', col, [fw, cy(sh - yb - 0.1), ds]);
      }
    }
    // 内側(ボンネット・床)。車軸の所は 床まで(黒い足)、タイヤの上の内側は 黒い 内張り
    const wi = w - 2 * fw, y0 = dzw < 0.12 ? 0 : yb;
    if (inW) {
      const yl = Math.min(top - 0.05, 2 * R + 0.07);
      P.b(C, 0, y0, zc, wi, yl - y0, ds, 'metal', DARK, [wi / 3, yl - y0, ds]);
      P.b(C, 0, yl, zc, wi, top - yl, ds, 'paint', col, [wi / 3, top - yl, ds]);
    } else if (glassOn) {   // 窓の下は 中の黒い革(ガラスを割ると見える)
      P.b(C, 0, y0, zc, wi, top - 0.1 - y0, ds, 'metal', DARK, [wi / 3, top - 0.1 - y0, ds]);
      P.b(C, 0, top - 0.1, zc, wi, 0.1, ds, 'fabric', o.leather || 0x2a1a14, [wi / 3, 0.1, ds]);
    } else if (!end && top - y0 > 0.3) {   // 中身は 黒い金属(こわれやすい)、上の面だけ 塗装
      P.b(C, 0, y0, zc, wi, top - 0.12 - y0, ds, 'metal', DARK, [wi / 3, top - 0.12 - y0, ds]);
      P.b(C, 0, top - 0.12, zc, wi, 0.12, ds, 'paint', col, [wi / 3, 0.12, ds]);
    } else P.b(C, 0, y0, zc, wi, top - y0, ds, 'paint', col, [wi / 3, cy(top - y0), ds]);
    // 窓と屋根
    if (glassOn) {
      const cw = w - 0.44, g1 = gr - 0.05;
      if (t < S.cpil) {   // 後ろ: 太い柱(塗装)+ まん中に後ろのガラス
        for (const sx of [-1, 1]) P.b(C, sx * (cw / 2 - 0.14), sh, zc, 0.28, g1 - sh, ds, 'paint', roofCol, [0.28, g1 - sh, ds]);
        P.b(G, 0, sh, zc, cw - 0.56, g1 - sh, ds, 'paint', tint, [(cw - 0.56) / 2, g1 - sh, ds]);
      } else if (t > S.ws) {   // 前: 細い柱 + 前のガラス
        for (const sx of [-1, 1]) P.b(C, sx * (cw / 2 - 0.04), sh, zc, 0.08, g1 - sh, ds, 'paint', roofCol, [0.08, g1 - sh, ds]);
        P.b(G, 0, sh, zc, cw - 0.16, g1 - sh, ds, 'paint', tint, [(cw - 0.16) / 3, g1 - sh, ds]);
      } else P.b(G, 0, sh, zc, cw, g1 - sh, ds, 'paint', tint, [cw / 4, g1 - sh, ds]);
      P.b(RF, 0, g1, zc, cw, 0.05, ds, 'paint', roofCol, [cw / 3, 0.05, ds]);
      // 窓の下の 銀のふち
      for (const sx of [-1, 1]) P.b(TR, sx * (cw / 2 + 0.02), sh, zc, 0.04, 0.03, ds, 'chrome', CHROME, [0.04, 0.03, ds]);
      // ドアの取っ手(窓のまん中あたり)
      if (!handle && t > (S.cpil + S.ws) / 2) {
        handle = true;
        for (const sx of [-1, 1]) P.b(TR, sx * (w / 2 + 0.01), sh - 0.13, zc, 0.02, 0.04, ds * 0.9, 'chrome', CHROME, 1);
      }
      // ミラー(前のガラスの根もと)
      if (!mirror && t > S.ws) {
        mirror = true;
        const M = K.body('cr_mirror', { snd: 'car_crush' });
        for (const sx of [-1, 1]) { P.b(M, sx * (w / 2 - 0.05), sh, zc, 0.1, 0.06, ds, 'paint', DARK, 1); P.b(M, sx * (w / 2 + 0.06), sh + 0.04, zc, 0.16, 0.1, ds, 'paint', col, 1); }
      }
    }
  }
  // タイヤ4本
  for (const az of [zf, zr]) for (const sx of [-1, 1]) wheel(K, P, sx * (W / 2 - 0.135), az, sx, o.rim || 0xd4d8de, o.cap || 0x1a1b1e, o.vis === sx);
  // 前: 細くてするどい白いライト・光る線・黒いグリル・下の口
  const fz = L / 2 + 0.01, hN = lerp(S.hood, 1), wN = W - 0.2, yN = S.clear + 0.09;
  const F = K.body('cr_front', { stick: true, snd: 'glass_small' });
  for (const sx of [-1, 1]) {
    P.b(F, sx * (wN / 2 - 0.25), hN - 0.13, fz, 0.38, 0.07, 0.02, 'lamp', 0xf4f8ff, [0.19, 0.07, 0.02]);
    P.b(F, sx * (wN / 2 - 0.29), hN - 0.17, fz, 0.3, 0.025, 0.02, 'led', 0xffd27a, 1);
    P.b(F, sx * (wN / 2 - 0.2), yN + 0.02, fz, 0.32, 0.12, 0.02, 'plastic', DARK, 1);
  }
  P.b(F, 0, yN + 0.02, fz, 0.66, 0.2, 0.02, 'plastic', DARK, [0.33, 0.2, 0.02]);
  for (let i = 0; i < 2; i++) P.b(F, 0, yN + 0.07 + i * 0.08, fz + 0.015, 0.62, 0.02, 0.01, 'chrome', CHROME, [0.31, 0.02, 0.01]);
  P.b(F, 0, yN - 0.01, fz, wN - 0.1, 0.03, 0.02, 'plastic', DARK, [(wN - 0.1) / 2, 0.03, 0.02]);   // くちびる(グリルの下に くっつける)
  // 後ろ: 横いっぱいの赤いライト・黒いディフューザー・4本の出口
  const bz = -L / 2 - 0.01, hT = lerp(S.hood, 0);
  const Bk = K.body('cr_back', { stick: true, snd: 'glass_small' });
  P.b(Bk, 0, hT - 0.12, bz, wN - 0.06, 0.05, 0.02, 'lamp', 0xff1a28, [(wN - 0.06) / 4, 0.05, 0.02]);
  for (const sx of [-1, 1]) P.b(Bk, sx * (wN / 2 - 0.2), hT - 0.22, bz, 0.34, 0.08, 0.02, 'lamp', 0xd01020, 1);
  P.b(Bk, 0, yN, bz, wN - 0.3, 0.14, 0.02, 'plastic', DARK, [(wN - 0.3) / 3, 0.14, 0.02]);
  for (const x of [-0.5, -0.36, 0.36, 0.5]) P.b(Bk, x, yN + 0.03, bz - 0.02, 0.1, 0.08, 0.02, 'chrome', CHROME, 1);
  // 後ろの羽(ウェッジ型だけ)
  if (S.wing) {
    const Wg = K.body('cr_wing', { snd: 'car_crush' }), zw = -L / 2 + 1.5 * ds, hw = lerp(S.hood, 1.5 * ds / L);
    for (const sx of [-1, 1]) P.b(Wg, sx * 0.48, hw, zw, 0.06, 0.2, ds * 0.6, 'plastic', DARK, 1);
    P.b(Wg, 0, hw + 0.2, zw, W - 0.24, 0.04, ds * 1.6, 'paint', o.wingColor || DARK, [(W - 0.24) / 3, 0.04, ds * 1.6]);
    for (const sx of [-1, 1]) P.b(Wg, sx * (W / 2 - 0.14), hw + 0.1, zw, 0.03, 0.14, ds * 1.6, 'paint', o.wingColor || DARK, 1);
  }
}

export default {
  id: 'v2-cars', no: 9,
  title: '高級車のショールーム', sub: 'ピカピカの 車を',
  color: '#6a2a2a', time: 60, hp: 1.48, backdrop: 'dusk',
  camera: { pos: [0.7, 2.6, 3.4], look: [-0.2, 0.6, -7.5], fov: 64 },
  light: { sky: '#ffe8d6', ground: '#5a4a44', skyPower: 0.8, sunPower: 0.6, sunColor: '#ffb070', sun: [-1, 0.45, -0.6], bg: '#2a1c22',
    points: [{ pos: [0, 3.4, -3.4], color: '#fff4e8', power: 11, distance: 8 }, { pos: [0, 3.1, -9.8], color: '#ffe8d4', power: 13, distance: 8 }] },
  spot: { pos: [0.6, 4.3, -3.0], target: [0, 0.4, -7.2], power: 90, angle: 0.95 },
  blast: 0.62,   // 車は かたいので 少し大きめ
  bgm: { tempo: 104, key: 'A', mood: 'elegant' },
  room: { x0: -2.75, x1: 2.75, zf: 0.9, zb: -15.2, h: 4.6, wall: 0xe8e6e2, baseColor: 0x3a3a3e,
    windowsL: [[-14.4, -11.0], [-10.3, -6.9], [-6.2, -2.8]], windowsR: [[-14.4, -11.0]], winY: [0.15, 4.0], glass: 0xd8e8f2,
    floor: { mat: 'marble', colors: [0xe2e2e4, 0xc9cace], tile: 1.0 },
    pillarX: [-2.45, 2.45], pillarZ: [-8.6, -13.6], pillarColor: 0xf0efec, pillarMat: 'plaster', pillarSize: 0.5,
    beamColor: 0xdedcd8, ceilColor: 0xf2f1ee, lampX: [-1.5, 1.5], lampZ: [-3.0, -5.6], lampColor: 0xfff8ec },
  props: {
    cr_car(K, P, o) { car(K, P, o); },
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
        const C = K.body('pillar');   // 名前を pillar にすると 柱の割れる音
        P.b(C, x, 0, z, sz, y0, sz, 'plaster', 0xf2f1ee, [sz / 2, y0 / 4, sz / 2]);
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
    ['cr_car', -0.35, -2.1, 0, { L: 4.6, W: 2.0, style: 'gt', color: 0xb3101c, roof: 0x141518, rim: 0xdfe3e8, cap: 0xd4a640, vis: 1 }],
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
