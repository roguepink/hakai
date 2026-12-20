// 組み立ての道具箱(v2)。物を「かたまり(箱)」の集まりで作る。
//   ステージは items: [['desk', x, z, 向き(0〜3), {…}], …] と並べるだけ。新しい物は PREFABS に関数を1つ足す。
//   向き: 0 = 正面がカメラ側(+z)、1 = 90度まわす、2 = 後ろ向き、3 = 270度
//   body の印: stick = ほかの物に触れていれば支えになる(天井の照明・壁の物)、shatter = 当たると全部いっぺんに割れる(ガラス)、cnt:false = 「壊した割合」に数えない

export function makeKit() {
  const K = { chunks: [], bodies: [], area: 0 };   // area = 今 作っているエリアの番号(0から)
  K.body = (name, opt) => { const b = Object.assign({ id: K.bodies.length, name, stick: false, shatter: false, cnt: true, area: K.area }, opt || {}); K.bodies.push(b); return b.id; };
  // 世界の座標で箱を作り、cell(数字か [x,y,z])の大きさに切り分ける
  K.box = (body, x0, y0, z0, x1, y1, z1, mat, color, cell) => {
    const c = Array.isArray(cell) ? cell : [cell || 0.4, cell || 0.4, cell || 0.4];
    const nx = Math.max(1, Math.round((x1 - x0) / c[0])), ny = Math.max(1, Math.round((y1 - y0) / c[1])), nz = Math.max(1, Math.round((z1 - z0) / c[2]));
    const dx = (x1 - x0) / nx, dy = (y1 - y0) / ny, dz = (z1 - z0) / nz;
    for (let ix = 0; ix < nx; ix++) for (let iy = 0; iy < ny; iy++) for (let iz = 0; iz < nz; iz++) {
      K.chunks.push({ x0: x0 + ix * dx, y0: y0 + iy * dy, z0: z0 + iz * dz, x1: x0 + (ix + 1) * dx, y1: y0 + (iy + 1) * dy, z1: z0 + (iz + 1) * dz, mat, color, body, area: K.bodies[body] ? K.bodies[body].area : K.area });
    }
  };
  // 置き場所(x, z)と向き rot で、物の中の座標 → 世界の座標
  K.at = (x, z, rot, y) => {
    const r = ((rot || 0) % 4 + 4) % 4, yb = y || 0;
    const tf = (lx, lz) => r === 0 ? [x + lx, z + lz] : r === 1 ? [x + lz, z - lx] : r === 2 ? [x - lx, z - lz] : [x - lz, z + lx];
    return {
      // 中心 (cx, cz)・下の高さ y・大きさ (w, h, d)
      b(body, cx, y0, cz, w, h, d, mat, color, cell) {
        const a = tf(cx - w / 2, cz - d / 2), b = tf(cx + w / 2, cz + d / 2);
        let cc = cell;
        if (Array.isArray(cell) && (r === 1 || r === 3)) cc = [cell[2], cell[1], cell[0]];
        K.box(body, Math.min(a[0], b[0]), yb + y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), yb + y0 + h, Math.max(a[1], b[1]), mat, color, cc);
      },
      tf,
    };
  };
  K.tgN = 0;
  K.add = (kind, x, z, rot, opt) => {
    const f = PREFABS[kind]; if (!f) { console.warn('知らない物', kind); return; }
    const b0 = K.bodies.length;
    f(K, K.at(x, z, rot, opt && opt.y), opt || {}, x, z, rot || 0);
    // 物1つ(K.add 1回)を 1つとして数える(のこり ○個)。部屋・間の壁・数えない物(opt.free)は のぞく
    // target をつけると ▼の物(エリアの主役)。数字は「何割こわせば こわれた とするか」
    if (kind !== 'room' && kind !== 'partition' && !(opt && opt.free)) {
      const tg = ++K.tgN, pct = opt && typeof opt.target === 'number' ? opt.target : 0.28;
      for (let i = b0; i < K.bodies.length; i++) if (K.bodies[i].cnt) { K.bodies[i].tg = tg; K.bodies[i].tgPct = pct; K.bodies[i].tgMark = !!(opt && opt.target); if (opt && opt.mark) K.bodies[i].markOff = opt.mark; }
    }
  };
  return K;
}

// ガラスの切る大きさ: 0.1m を基本に、大きな板は 1枚 90個くらいまでに おさえる(重くしない)。w・h は板の はば・高さ
export const gcell = (w, h, lim) => { const c = Math.max(0.1, Math.min(0.25, Math.sqrt(Math.abs(w * h) / (lim || 90)))); return [c, c, c]; };
const pick = (a, i) => a[((i % a.length) + a.length) % a.length];
const BOOKS = [0x6b2f2a, 0x2f4a6b, 0x7a6a3a, 0x3d5a3f, 0x8a8478, 0x4a3b5a, 0x9a8f7a, 0x5b3a2e, 0x2e3e4e];
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 画面の中の絵(表・棒グラフ・折れ線・文字の行)。光る小さな箱を 画面の上に 重ねて描く。kind で 4種類
export function screenUI(P, M, cx, y0, zf, w, h, kind) {
  // 小さい箱も 縦・横とも 0.012m より大きくする(画面と つながる判定のため)
  const x0 = cx - w / 2, S = (x, y, bw, bh, c) => P.b(M, x0 + x + bw / 2, y0 + y, zf, bw, bh, 0.004, 'screen', c, 1);
  const k = Math.abs(kind | 0) % 4, m = 0.025;
  S(m, h - 0.045, w - m * 2, 0.026, 0xe6eefa);                        // 上の 白い帯
  S(m, h - 0.04, 0.04, 0.016, k % 2 ? 0xff8a5a : 0x5ad08a);           // 帯の中の 色の印
  if (k === 0 || k === 2) {   // 左: 棒グラフ
    const H = k ? [0.07, 0.11, 0.15, 0.12, 0.19] : [0.12, 0.08, 0.16, 0.2, 0.14], C = [0x4fa8ff, 0x4fa8ff, 0xffc24a, 0x4fa8ff, 0xff6a6a];
    S(m, 0.024, w * 0.5, 0.014, 0x8aa4c4);                            // 横の じく
    for (let i = 0; i < 5; i++) S(m + 0.012 + i * w * 0.095, 0.034, w * 0.06, H[i], C[i]);
  } else {   // 左: 折れ線(小さな 段の 点を つなぐ)
    const Y = k === 1 ? [0.05, 0.08, 0.07, 0.12, 0.1, 0.16, 0.19] : [0.17, 0.13, 0.15, 0.1, 0.11, 0.07, 0.06];
    S(m, 0.024, w * 0.5, 0.014, 0x8aa4c4);
    for (let i = 0; i < 7; i++) S(m + 0.01 + i * w * 0.07, 0.034 + Y[i], w * 0.06, 0.015, k === 1 ? 0x5ae0a0 : 0xff7a5a);
  }
  // 右: 表(色の 印 + 文字の 行)
  for (let r = 0; r < 4; r++) {
    const y = 0.04 + r * (h - 0.11) / 4;
    S(w * 0.58, y, 0.018, 0.018, [0x4fa8ff, 0xffc24a, 0x5ad08a, 0xff6a6a][(r + k) % 4]);
    S(w * 0.58 + 0.028, y, w * (r % 2 ? 0.2 : 0.3), 0.016, 0xb8cce6);
  }
}

export const PREFABS = {
  // ---------- 部屋 ----------
  // opt { x0, x1, zf(手前), zb(奥), h, wall, windowsL:[[z0,z1]…], windowsR, windowsB:[[x0,x1]…], winY:[y0,y1],
  //       floor:{ mat, colors:[色,色], tile }, wallMat, glass(窓の色), pillarMat, pillarColor, pillarSize, beamColor, ceilColor, ceilMat, baseColor, lamps:'panel'|'none', lampColor }
  //   部屋は x -7.5〜7.5・z -17〜3.5 の中に収める(床の升目の範囲)
  room(K, P, o) {
    const T = 0.3, H = o.h + 0.25, x0 = o.x0, x1 = o.x1, zf = o.zf, zb = o.zb, wy = o.winY || [0.95, 2.45];
    // 床(カーペットのタイル・割合に数えない)
    const F = K.body('floor', { cnt: false }), FS = K.body('floorSlab', { cnt: false });
    const fl = o.floor || {}, fm = fl.mat || 'carpet', fc = fl.colors || [0x555a62, 0x4c5159], ft = fl.tile || 0.6;
    for (let x = x0; x < x1 - 1e-6; x += ft) for (let z = zb; z < zf - 1e-6; z += ft) {
      const k = (Math.round((x - x0) / ft) + Math.round((z - zb) / ft)) % fc.length;
      K.box(F, x, -0.05, z, Math.min(x1, x + ft), 0, Math.min(zf, z + ft), fm, fc[k], ft);
      K.box(FS, x, -0.3, z, Math.min(x1, x + ft), -0.05, Math.min(zf, z + ft), 'concrete', 0x8a8780, ft);   // 床の下のコンクリート
    }
    // 壁(しっくい)。窓の所はあけて、ガラスと窓わくを入れる
    const wall = (name, fixedLo, fixedHi, axis, u0, u1, wins) => {
      const W = K.body(name);
      const cu = 0.45, cy = H / 8;
      const wb = wins.map(() => [1e9, -1e9, 1e9, -1e9]);   // 実際にあけた所(升目に合わせる)
      let row = 0;
      for (let y = 0; y < H - 1e-6; y += cy, row++) {
        const off = row % 2 ? cu / 2 : 0;   // レンガのように 段ごとに半分ずらす
        for (let u = u0 - off; u < u1 - 1e-6; u += cu) {
          const a = Math.max(u0, u), e = Math.min(u1, u + cu); if (e - a < 0.05) continue;
          const uc = (a + e) / 2, ycn = y + cy / 2;
          const k = wins.findIndex((w) => uc > w[0] && uc < w[1] && ycn > wy[0] && ycn < wy[1]);
          if (k >= 0) { const B = wb[k]; B[0] = Math.min(B[0], a); B[1] = Math.max(B[1], e); B[2] = Math.min(B[2], y); B[3] = Math.max(B[3], y + cy); continue; }
          if (axis === 'x') K.box(W, fixedLo, y, a, fixedHi, y + cy, e, o.wallMat || 'plaster', o.wall || 0xc9c5bc, 9);
          else K.box(W, a, y, fixedLo, e, y + cy, fixedHi, o.wallMat || 'plaster', o.wall || 0xc9c5bc, 9);
        }
      }
      wb.forEach((B) => {   // 窓: 下わく(金属)+ まん中の柱 + ガラス 2枚
        if (B[0] > B[1]) return;
        const S = K.body(name + '-sill', { stick: true });
        const mid = (B[0] + B[1]) / 2, y0 = B[2], y1 = B[3], c = (fixedLo + fixedHi) / 2;
        const bx = (u0_, y0_, u1_, y1_, t0, t1, mat, col, cell) => (axis === 'x' ? K.box(S, t0, y0_, u0_, t1, y1_, u1_, mat, col, cell) : K.box(S, u0_, y0_, t0, u1_, y1_, t1, mat, col, cell));
        bx(B[0], y0, B[1], y0 + 0.05, fixedLo, fixedHi, 'metal', 0x9aa0a6, 9);
        bx(mid - 0.03, y0 + 0.05, mid + 0.03, y1, fixedLo, fixedHi, 'metal', 0x9aa0a6, 9);
        for (const [a, b] of [[B[0], mid - 0.03], [mid + 0.03, B[1]]]) {
          const G = K.body('pane', { shatter: true, stick: true });
          const gc = gcell(b - a, y1 - y0 - 0.05);
          if (axis === 'x') K.box(G, c - 0.01, y0 + 0.05, a, c + 0.01, y1, b, 'glass', o.glass || 0xcfe6f0, gc);
          else K.box(G, a, y0 + 0.05, c - 0.01, b, y1, c + 0.01, 'glass', o.glass || 0xcfe6f0, gc);
        }
      });
      // はば木(床ぎわの黒い帯)
      const B = K.body(name + '-base', { stick: true });
      if (axis === 'x') { const xx = fixedLo < 0 ? fixedHi : fixedLo - 0.02; K.box(B, xx, 0, u0, xx + 0.02, 0.09, u1, 'plastic', o.baseColor || 0x2a2b2e, [0.02, 0.09, 0.9]); }
      else K.box(B, u0, 0, fixedHi, u1, 0.09, fixedHi + 0.02, 'plastic', o.baseColor || 0x2a2b2e, [0.9, 0.09, 0.02]);
    };
    const sk = o.skip || [];   // 作らない壁: 'L' 'R' 'B'(となりのエリアとの間は partition で作る)。'F' = 手前の壁を作る
    if (!sk.includes('L')) wall('wallL', x0 - T, x0, 'x', zb - T, zf, o.windowsL || []);
    if (!sk.includes('R')) wall('wallR', x1, x1 + T, 'x', zb - T, zf, o.windowsR || []);
    if (!sk.includes('B')) wall('wallB', zb - T, zb, 'z', x0, x1, o.windowsB || []);
    if (o.front) wall('wallF', zf, zf + T, 'z', x0, x1, o.windowsF || []);
    // 天井: 柱 → 大梁(奥へ)→ 小梁(横)→ 天井の板。柱を壊すと上が落ちる
    const by0 = o.h - 0.35, by1 = o.h - 0.1;
    for (const px of o.pillarX) {
      for (const pz of o.pillarZ) { const Pp = K.body('pillar'), ps = (o.pillarSize || 0.64) / 2; K.box(Pp, px - ps, 0, pz - ps, px + ps, by0, pz + ps, o.pillarMat || 'concrete', o.pillarColor || 0x9b9993, [ps * 2 / 3, by0 / 9, ps * 2 / 3]); }
      const Bm = K.body('beam', { span: 2.6 }); K.box(Bm, px - 0.2, by0, zb, px + 0.2, by1, zf, 'concrete', o.beamColor || 0x8e8c86, [0.4, 0.25, 0.5]);
    }
    const js = [];
    for (let z = zf - 0.3; z > zb; z -= 1.5) js.push(z);
    js.push(zb + 0.12);
    for (const jz of js) { const J = K.body('joist', { span: 2.6 }); K.box(J, x0, by1, jz - 0.12, x1, o.h, jz + 0.12, 'concrete', o.beamColor || 0x86847e, [0.5, 0.2, 0.24]); }
    for (let i = 0; i < js.length - 1; i++) {
      const S = K.body('slab', { span: 1.2 });
      K.box(S, x0, o.h, js[i + 1], x1, o.h + 0.12, js[i], o.ceilMat || 'ceil', o.ceilColor || 0xd4d2cb, [0.5, 0.12, 0.5]);
    }
    // 照明(小梁の下にぶら下がる・stick)
    if (o.lamps !== 'none') for (const lz of (o.lampZ || [])) for (const lx of (o.lampX || [])) {
      const jz = js.reduce((a, b) => (Math.abs(b - lz) < Math.abs(a - lz) ? b : a));
      const L = K.body('lamp', { stick: true, lamp: true });
      K.box(L, lx - 0.62, by1 - 0.05, jz - 0.12, lx + 0.62, by1, jz + 0.12, 'metal', 0xb9bcbf, [0.31, 0.05, 0.24]);
      K.box(L, lx - 0.58, by1 - 0.08, jz - 0.08, lx + 0.58, by1 - 0.05, jz + 0.08, 'lamp', o.lampColor || 0xfff6e0, [0.29, 0.03, 0.16]);
    }
  },

  // ---------- エリアの間の壁 ----------
  // 次のエリアへ進むときに はじけ飛ぶ壁。x, z = 壁のまん中、向き 0 = 横(x)にのびる・1 = 奥(z)にのびる
  // o { w(長さ), h(高さ), t(厚さ), opensTo(開くエリアの番号), mat, color, doorW(まん中のあき) }
  partition(K, P, o) {
    const W = K.body('partition', { opensTo: o.opensTo, cnt: false }), w = o.w || 8, hh = o.h || 3.3, h = hh - 0.6, t = o.t || 0.3, mat = o.mat || 'plaster', col = o.color || 0xc9c5bc;
    const Hd = K.body('header', { fixed: true, cnt: false });   // 上の はり(残る)。天井は これが支える
    P.b(Hd, 0, h, 0, w + 0.3, hh - h, t + 0.1, 'concrete', o.headerColor || 0x8e8c86, [0.5, hh - h, t + 0.1]);
    const cy = h / 8, cu = 0.45, dw = o.doorW || 0;
    let row = 0;
    for (let y = 0; y < h - 1e-6; y += cy, row++) {
      const off = row % 2 ? cu / 2 : 0;
      for (let u = -w / 2 - off; u < w / 2 - 1e-6; u += cu) {
        const a = Math.max(-w / 2, u), e = Math.min(w / 2, u + cu); if (e - a < 0.05) continue;
        if (dw && (a + e) / 2 > -dw / 2 && (a + e) / 2 < dw / 2 && y < 2.2) continue;
        P.b(W, (a + e) / 2, y, 0, e - a, Math.min(cy, h - y), t, mat, col, 9);
      }
    }
  },

  // ---------- 家具・機械 ----------
  desk(K, P, o) {
    const D = K.body('desk');
    P.b(D, 0, 0.72, 0, 1.4, 0.04, 0.7, 'wood', o.top || 0x8b6c4e, [0.35, 0.04, 0.35]);
    for (const [x, z] of [[-0.66, -0.31], [0.66, -0.31], [-0.66, 0.31], [0.66, 0.31]]) P.b(D, x, 0, z, 0.05, 0.72, 0.05, 'metal', 0x55585c, [0.05, 0.24, 0.05]);
    P.b(D, 0, 0.3, -0.31, 1.27, 0.4, 0.02, 'metal', 0x6a6d70, [0.32, 0.2, 0.02]);
    P.b(D, 0.42, 0, 0.02, 0.4, 0.7, 0.58, 'plastic', 0x7d8085, [0.2, 0.22, 0.29]);
    for (let i = 0; i < 3; i++) P.b(D, 0.42, 0.22 + i * 0.2, 0.32, 0.14, 0.02, 0.02, 'metal', 0xc8cbce, [0.14, 0.02, 0.02]);   // 取っ手
    const mon = o.mon != null ? o.mon : 2;
    for (let i = 0; i < mon; i++) PREFABS.monitor(K, P, { x: mon === 1 ? 0 : -0.31 + i * 0.6, z: -0.14, y: 0.76, screen: pick([0xa8c8ff, 0xd8e6ff, 0x86b4f0], (o.i || 0) + i), ui: (o.i || 0) * 2 + i });
    const KB = K.body('keyboard'); P.b(KB, -0.05, 0.76, 0.14, 0.44, 0.025, 0.14, 'plastic', 0x2b2d31, [0.11, 0.025, 0.14]);
    const MS = K.body('mouse'); P.b(MS, 0.3, 0.76, 0.16, 0.06, 0.03, 0.1, 'plastic', 0x2b2d31, 1);
    if (o.papers !== false) { const PA = K.body('papers'); P.b(PA, -0.55, 0.76, 0.12, 0.22, 0.07, 0.3, 'paper', 0xeeeee8, [0.11, 0.035, 0.15]); }
    if (o.mug) { const MG = K.body('mug'); P.b(MG, 0.55, 0.76, 0.18, 0.08, 0.1, 0.08, 'plastic', o.mug, 1); }
    const PC = K.body('pc'); P.b(PC, -0.42, 0, 0.0, 0.2, 0.44, 0.44, 'plastic', 0x1f2023, [0.1, 0.22, 0.22]);
    P.b(PC, -0.42, 0.36, 0.225, 0.03, 0.03, 0.01, 'led', 0x7fd0ff, 1);
    const CB = K.body('cable', { stick: true }); P.b(CB, -0.2, 0.05, -0.3, 0.015, 0.67, 0.015, 'plastic', 0x111214, [0.015, 0.22, 0.015]);
  },
  monitor(K, P, o) {
    const M = K.body('monitor');
    P.b(M, o.x, o.y, o.z, 0.22, 0.015, 0.16, 'metal', 0x3a3c40, [0.11, 0.015, 0.16]);
    P.b(M, o.x, o.y + 0.015, o.z - 0.05, 0.04, 0.16, 0.03, 'metal', 0x3a3c40, [0.04, 0.08, 0.03]);
    P.b(M, o.x, o.y + 0.175, o.z - 0.045, 0.58, 0.36, 0.04, 'plastic', 0x18191b, [0.145, 0.12, 0.04]);
    P.b(M, o.x, o.y + 0.195, o.z - 0.022, 0.54, 0.32, 0.006, 'screen', o.dark || 0x1c3656, [0.135, 0.107, 0.006]);
    screenUI(P, M, o.x, o.y + 0.195, o.z - 0.017, 0.54, 0.32, o.ui != null ? o.ui : o.screen | 0);
  },
  chair(K, P, o) {
    const C = K.body('chair'), fab = o.color || 0x2e3238;
    P.b(C, 0, 0.05, 0, 0.56, 0.03, 0.06, 'metal', 0x3c3e42, [0.28, 0.03, 0.06]);
    P.b(C, 0, 0.05, 0, 0.06, 0.03, 0.56, 'metal', 0x3c3e42, [0.06, 0.03, 0.28]);
    for (const [x, z] of [[-0.26, 0], [0.26, 0], [0, -0.26], [0, 0.26]]) P.b(C, x, 0, z, 0.05, 0.05, 0.05, 'plastic', 0x1b1c1e, 1);
    P.b(C, 0, 0.08, 0, 0.05, 0.36, 0.05, 'metal', 0x6d7075, [0.05, 0.18, 0.05]);
    P.b(C, 0, 0.44, 0, 0.5, 0.08, 0.48, 'fabric', fab, [0.17, 0.08, 0.16]);
    P.b(C, 0, 0.52, -0.21, 0.46, 0.56, 0.07, 'fabric', fab, [0.155, 0.19, 0.07]);
    for (const x of [-0.23, 0.23]) P.b(C, x, 0.52, -0.02, 0.04, 0.2, 0.3, 'plastic', 0x1b1c1e, [0.04, 0.2, 0.15]);
  },
  cabinet(K, P, o) {
    const C = K.body('cabinet'), h = o.h || 1.32, n = o.n || 4, col = o.color || 0x8d8f8a;
    P.b(C, 0, 0, 0, 0.46, h, 0.62, 'metal', col, [0.23, h / n, 0.21]);
    for (let i = 0; i < n; i++) { P.b(C, 0, (i + 0.55) * h / n, 0.315, 0.16, 0.025, 0.02, 'metal', 0xd0d2d4, [0.16, 0.025, 0.02]); P.b(C, 0, (i + 0.78) * h / n, 0.315, 0.08, 0.03, 0.01, 'paper', 0xe8e4d8, 1); }
  },
  bookshelf(K, P, o) {
    const S = K.body('shelf'), w = o.w || 0.9, h = o.h || 1.8, d = 0.32, wood = o.color || 0x6e5640;
    P.b(S, -w / 2 + 0.015, 0, 0, 0.03, h, d, 'wood', wood, [0.03, h / 6, d]);
    P.b(S, w / 2 - 0.015, 0, 0, 0.03, h, d, 'wood', wood, [0.03, h / 6, d]);
    P.b(S, 0, 0, -d / 2 + 0.01, w - 0.06, h, 0.02, 'wood', wood, [w / 3, h / 6, 0.02]);
    const rows = 5;
    for (let r = 0; r <= rows; r++) {
      const y = r * (h - 0.03) / rows;
      P.b(S, 0, y, 0.01, w - 0.06, 0.03, d - 0.02, 'wood', wood, [w / 3, 0.03, d]);
      if (r === rows) break;
      let x = -w / 2 + 0.04;
      while (x < w / 2 - 0.1) {
        const bw = 0.03 + rnd() * 0.045, bh = 0.18 + rnd() * 0.1;
        if (rnd() < 0.12) { x += bw; continue; }
        const B = K.body('book');
        P.b(B, x + bw / 2, y + 0.03, 0.03, bw - 0.004, Math.min(bh, (h - 0.03) / rows - 0.05), 0.22, 'paper', pick(BOOKS, (rnd() * 99) | 0), [bw, 0.3, 0.22]);
        x += bw;
      }
    }
  },
  copier(K, P) {
    const C = K.body('copier');
    P.b(C, 0, 0, 0, 0.9, 0.86, 0.66, 'plastic', 0xcdcbc4, [0.225, 0.215, 0.22]);
    for (let i = 0; i < 3; i++) P.b(C, 0, 0.12 + i * 0.22, 0.335, 0.7, 0.02, 0.01, 'plastic', 0x77787a, [0.35, 0.02, 0.01]);
    P.b(C, 0, 0.86, 0, 0.9, 0.12, 0.66, 'plastic', 0xb9b7b0, [0.3, 0.12, 0.33]);
    P.b(C, 0.28, 0.98, 0.22, 0.26, 0.05, 0.16, 'plastic', 0x2e3034, [0.13, 0.05, 0.16]);
    P.b(C, 0.28, 1.03, 0.22, 0.2, 0.005, 0.1, 'screen', 0x8fe0c0, [0.1, 0.005, 0.1]);
  },
  vending(K, P) {
    const V = K.body('vending');
    P.b(V, 0, 0, -0.05, 0.95, 1.85, 0.65, 'metal', 0x6e2224, [0.24, 0.23, 0.22]);
    P.b(V, -0.13, 0.62, 0.28, 0.62, 1.1, 0.02, 'metal', 0x3a3c40, [0.2, 0.22, 0.02]);
    for (let r = 0; r < 4; r++) P.b(V, -0.13, 0.66 + r * 0.26, 0.31, 0.6, 0.02, 0.08, 'metal', 0x9aa0a6, [0.3, 0.02, 0.08]);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const B = K.body('can'); P.b(B, -0.38 + c * 0.1, 0.68 + r * 0.26, 0.3, 0.07, 0.15, 0.06, 'metal', pick([0xb03a2e, 0x2e6fb0, 0xe0c040, 0x3a8a4a, 0xdedede], r * 3 + c), 1); }
    P.b(V, -0.13, 1.68, 0.3, 0.6, 0.03, 0.03, 'lamp', 0xf2f6ff, [0.3, 0.03, 0.03]);
    const G = K.body('vend-glass', { shatter: true, stick: true }); P.b(G, -0.13, 0.62, 0.37, 0.62, 1.1, 0.02, 'glass', 0xdfefff, [0.1, 0.1, 0.02]);
    P.b(V, 0.34, 0.75, 0.275, 0.18, 0.7, 0.02, 'screen', 0xffe7a8, [0.09, 0.175, 0.02]);
    P.b(V, 0, 0.12, 0.275, 0.6, 0.25, 0.02, 'plastic', 0x111214, [0.3, 0.25, 0.02]);
  },
  water(K, P) {
    const W = K.body('water');
    P.b(W, 0, 0, 0, 0.32, 1.0, 0.32, 'plastic', 0xe6e6e2, [0.16, 0.25, 0.16]);
    P.b(W, 0, 0.62, 0.165, 0.12, 0.05, 0.02, 'metal', 0x9aa0a6, 1);
    const B = K.body('bottle'); P.b(B, 0, 1.0, 0, 0.26, 0.42, 0.26, 'glass', 0x8fc8ee, 9);
  },
  rack(K, P, o) {
    const R = K.body('rack'), h = o.h || 2.0;
    P.b(R, 0, 0, 0, 0.6, h, 0.9, 'metal', 0x1d1f22, [0.3, h / 8, 0.3]);
    for (let r = 0; r < 14; r++) { const y = 0.15 + r * (h - 0.3) / 14; P.b(R, -0.2, y, 0.455, 0.06, 0.02, 0.01, 'led', r % 3 ? 0x58ff8a : 0xffb347, 1); P.b(R, 0.1, y, 0.455, 0.3, 0.06, 0.01, 'metal', 0x2c2f33, [0.3, 0.06, 0.01]); }
  },
  pillarBox(K, P, o) { const C = K.body('boxes'); P.b(C, 0, 0, 0, o.w || 0.5, o.h || 0.4, o.d || 0.4, 'paper', o.color || 0xa88a62, [0.25, 0.2, 0.2]); },
  boxes(K, P, o) {
    const n = o.n || 3; let y = 0;
    for (let i = 0; i < n; i++) { const B = K.body('box'), h = 0.32 + (i % 2) * 0.06; P.b(B, (i % 2) * 0.05, y, 0, 0.52 - i * 0.04, h, 0.42, 'paper', i % 2 ? 0xa3845c : 0xb49468, [0.26, h / 2, 0.21]); y += h; }
  },
  sofa(K, P, o) {
    const S = K.body('sofa'), c = o.color || 0x55606b, w = o.w || 1.8;
    P.b(S, 0, 0.06, 0, w, 0.36, 0.82, 'fabric', c, [0.3, 0.18, 0.27]);
    P.b(S, 0, 0.42, -0.31, w, 0.42, 0.2, 'fabric', c, [0.3, 0.21, 0.2]);
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) P.b(S, x, 0.42, 0.08, 0.2, 0.2, 0.6, 'fabric', c, [0.2, 0.2, 0.3]);
    for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [-0.35, 0.35]) P.b(S, x, 0, z, 0.06, 0.06, 0.06, 'wood', 0x3a2c20, 1);
  },
  table(K, P, o) {
    const T = K.body('table'), w = o.w || 2.2, d = o.d || 1.0;
    P.b(T, 0, 0.72, 0, w, 0.05, d, 'wood', o.color || 0x5a4232, [0.37, 0.05, 0.33]);
    for (const x of [-w / 2 + 0.35, w / 2 - 0.35]) { P.b(T, x, 0, 0, 0.12, 0.72, 0.5, 'metal', 0x4a4d52, [0.12, 0.24, 0.25]); }
  },
  whiteboard(K, P) {
    const W = K.body('whiteboard');
    for (const x of [-0.85, 0.85]) { P.b(W, x, 0, 0, 0.05, 1.9, 0.05, 'metal', 0xa8abae, [0.05, 0.38, 0.05]); P.b(W, x, 0, 0, 0.08, 0.04, 0.5, 'metal', 0xa8abae, [0.08, 0.04, 0.25]); }
    P.b(W, 0, 0.85, 0, 1.65, 1.0, 0.03, 'plastic', 0xf3f3f0, [0.33, 0.25, 0.03]);
    P.b(W, 0, 0.83, 0.03, 1.65, 0.03, 0.06, 'metal', 0xa8abae, [0.41, 0.03, 0.06]);
  },
  tv(K, P, o) {
    const S = K.body('tvstand'); P.b(S, 0, 0, 0, 1.6, 0.45, 0.42, 'wood', 0x3d3026, [0.32, 0.225, 0.21]);
    const T = K.body('tv'); P.b(T, 0, 0.45, -0.05, 0.3, 0.03, 0.22, 'metal', 0x222326, 1); P.b(T, 0, 0.48, -0.08, 0.06, 0.2, 0.04, 'metal', 0x222326, 1);
    P.b(T, 0, 0.62, -0.07, 1.5, 0.86, 0.05, 'plastic', 0x121315, [0.25, 0.215, 0.05]);
    P.b(T, 0, 0.65, -0.042, 1.44, 0.8, 0.006, 'screen', o.screen || 0x3b6fb8, [0.24, 0.2, 0.006]);
  },
  // ガラスの会議室の仕切り(横に x0〜x1、高さ h)
  glassWall(K, P, o) {
    const F = K.body('gframe'), w = o.w, h = o.h || 2.6, n = Math.max(1, Math.round(w / 1.2)), pw = w / n;
    P.b(F, 0, 0, 0, w, 0.08, 0.1, 'metal', 0x50545a, [0.4, 0.08, 0.1]);
    P.b(F, 0, h - 0.08, 0, w, 0.08, 0.1, 'metal', 0x50545a, [0.4, 0.08, 0.1]);
    for (let i = 0; i <= n; i++) P.b(F, -w / 2 + i * pw, 0.08, 0, 0.06, h - 0.16, 0.1, 'metal', 0x50545a, [0.06, (h - 0.16) / 4, 0.1]);
    for (let i = 0; i < n; i++) { const G = K.body('pane', { shatter: true, stick: true }); P.b(G, -w / 2 + (i + 0.5) * pw, 0.08, 0, pw - 0.06, h - 0.16, 0.02, 'glass', 0xd6ecf2, gcell(pw - 0.06, h - 0.16)); }
  },
};
