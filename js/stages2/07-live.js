// 7面「ライブハウス」(v2)。暗いホールを バーカウンターの内側から見る。
//   手前: バーカウンター(びん・グラス・ビールの注ぎ口)→ 立ち飲みテーブル・音の卓 → ミラーボール → 柵 → ステージ
//   ステージ: 積み上げた大きなスピーカー・ドラムセット・グランドピアノ・アンプ・マイク・鉄骨のトラスと色つきのライト・LED の壁
//   物の名前は lv_ で始める(ほかの面の物と ぶつからないように)。人は出さない。
const BLACK = 0x161618, ST = 0.9;   // ST = ステージの高さ
const pickc = (a, i) => a[((i % a.length) + a.length) % a.length];
const LIGHTS = [0xff3fa0, 0x3fb8ff, 0xffc040, 0x8a5cff, 0x40ffb0, 0xff5a3a];

// 円(x-y の面に立つ)。align: bottom / top / center
function disc(K, P, B, cx, y, cz, r0, r1, cell, d, mat, color, align) {
  const n = Math.ceil(r1 / cell), cells = [];
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const r = Math.hypot((i + 0.5) * cell, (j + 0.5) * cell);
    if (r <= r1 && r >= r0) cells.push([i, j]);
  }
  const jm = Math.min(...cells.map((c) => c[1])), jx = Math.max(...cells.map((c) => c[1])), hh = (jx - jm + 1) * cell;
  const base = align === 'top' ? y - hh : align === 'center' ? y - hh / 2 : y;
  for (const [i, j] of cells) P.b(B, cx + (i + 0.5) * cell, base + (j - jm) * cell, cz, cell, cell, d, mat, color, [cell, cell, d]);
}
// 寝かせた円(x-z の面)。y は下の高さ
function discH(K, P, B, cx, y, cz, r, cell, th, mat, color) {
  const n = Math.ceil(r / cell);
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    if (Math.hypot((i + 0.5) * cell, (j + 0.5) * cell) > r) continue;
    P.b(B, cx + (i + 0.5) * cell, y, cz + (j + 0.5) * cell, cell, th, cell, mat, color, [cell, th, cell]);
  }
}

function spk(K, P) {
  const w = 1.1, h = 0.88, d = 0.7, B = K.body('speaker', { snd: 'speaker_blow' });
  P.b(B, 0, 0, 0, w, h, d, 'wood', BLACK, [0.275, 0.293, 0.35]);
  for (const x of [-0.27, 0.27]) {
    disc(K, P, B, x, h / 2, d / 2 + 0.02, 0.15, 0.24, 0.08, 0.04, 'rubber', 0x232326, 'center');
    disc(K, P, B, x, h / 2, d / 2 + 0.02, 0, 0.15, 0.1, 0.04, 'metal', 0x3a3b40, 'center');
    P.b(B, x, h / 2 - 0.05, d / 2 + 0.06, 0.1, 0.1, 0.04, 'metal', 0x55565c, 1);
  }
  for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) for (const y of [0, h - 0.08]) P.b(B, x, y, d / 2 + 0.02, 0.08, 0.08, 0.04, 'chrome', 0xb8bcc2, 1);
}

export default {
  id: 'v2-live', no: 7,
  title: 'ライブハウス', sub: 'ステージを 鳴らしてこわす',
  color: '#5a2a6a', time: 60, hp: 1.36, backdrop: 'dark',
  camera: { pos: [0, 1.78, 0.4], look: [0, 1.6, -9], fov: 68 },
  light: { sky: '#6a5a9a', ground: '#140e18', skyPower: 0.8, sunPower: 0.0, bg: '#050407',
    points: [{ pos: [-1.9, 3.0, -7.6], color: '#ff4fb0', power: 22, distance: 10 }, { pos: [1.9, 3.0, -7.6], color: '#4fc0ff', power: 22, distance: 10 }] },
  spot: { pos: [0, 4.3, -5.8], target: [0, 1.0, -10.8], power: 95, angle: 0.95 },
  blast: 0.52,
  bgm: { tempo: 128, key: 'E', mood: 'drive' },
  room: { x0: -3.6, x1: 3.6, zf: 1.0, zb: -13.4, h: 4.6, wall: 0x232228, baseColor: 0x0c0c0e,
    floor: { mat: 'concrete', colors: [0x2c2c30, 0x333338], tile: 1.0 },
    pillarX: [-2.3, 2.3], pillarZ: [-3.4, -7.0], pillarColor: 0x3c3c42, pillarSize: 0.6,
    beamColor: 0x1e1e22, ceilColor: 0x18181b, lamps: 'none' },
  props: {
    // ステージの台(黒い木)+ 前の幕 + 光る縁
    lv_stage(K, P, o) {
      const S = K.body('stage');
      P.b(S, 0, 0, 0, 7.2, ST, 5.0, 'wood', 0x221e1c, [0.9, 0.45, 0.83]);
      const F = K.body('skirt', { stick: true });
      P.b(F, 0, 0, 2.515, 7.2, ST - 0.05, 0.03, 'fabric', 0x0d0d10, [0.6, 0.45, 0.03]);
      const L = K.body('edge', { stick: true, lamp: true });
      P.b(L, 0, ST - 0.05, 2.515, 7.2, 0.05, 0.03, 'led', 0x4a9aff, [0.6, 0.05, 0.03]);
    },
    // 大きなスピーカー1台(黒い箱+スピーカーの丸 2つ)
    lv_spk(K, P) { spk(K, P); },
    // スピーカーの山: 3段 + 上にラッパの箱
    lv_stack(K, P, o, x, z, r) {
      for (let i = 0; i < 3; i++) spk(K, K.at(x, z, r, ST + i * 0.88));
      const H = K.body('horn', { snd: 'speaker_blow' });
      P.b(H, 0, 3 * 0.88, 0, 1.1, 0.34, 0.7, 'wood', BLACK, [0.275, 0.34, 0.35]);
      P.b(H, 0, 3 * 0.88 + 0.06, 0.37, 0.8, 0.22, 0.04, 'metal', 0x2a2b30, [0.2, 0.22, 0.04]);
      P.b(H, 0, 3 * 0.88 + 0.12, 0.41, 0.5, 0.1, 0.04, 'metal', 0x111114, [0.25, 0.1, 0.04]);
    },
    // ドラムセット(台の上)
    lv_drums(K, P, o) {
      const R = K.body('riser'); P.b(R, 0, 0, 0, 2.2, 0.35, 1.8, 'wood', 0x1c1c1e, [0.44, 0.35, 0.45]);
      P.b(R, 0, 0.35, 0, 2.2, 0.02, 1.8, 'fabric', 0x4a1a20, [0.44, 0.02, 0.45]);
      const Y = 0.37, red = 0x9a1c28, head = 0xe8e4dc;
      const BD = K.body('bassdrum', { snd: 'drums' });
      disc(K, P, BD, 0, Y, 0.3, 0.29, 0.38, 0.095, 0.45, 'paint', red, 'bottom');
      disc(K, P, BD, 0, Y + 0.095, 0.3, 0, 0.29, 0.095, 0.45, 'plastic', head, 'bottom');
      P.b(BD, 0, Y + 0.33, 0.53, 0.18, 0.1, 0.01, 'plastic', 0x111114, 1);   // 前の皮の丸い穴(黒)
      for (const x of [-0.12, 0.12]) {
        const T = K.body('tom', { snd: 'drums' });
        P.b(T, x, Y + 0.76, 0.3, 0.24, 0.17, 0.24, 'paint', red, [0.12, 0.17, 0.12]);
        P.b(T, x, Y + 0.93, 0.3, 0.24, 0.02, 0.24, 'plastic', head, [0.12, 0.02, 0.12]);
      }
      const SN = K.body('snare', { snd: 'drums' });
      P.b(SN, -0.56, Y, 0.28, 0.03, 0.5, 0.03, 'chrome', 0xc8cbd0, [0.03, 0.25, 0.03]);
      P.b(SN, -0.56, Y + 0.5, 0.28, 0.34, 0.13, 0.34, 'chrome', 0xc8cbd0, [0.17, 0.13, 0.17]);
      P.b(SN, -0.56, Y + 0.63, 0.28, 0.34, 0.02, 0.34, 'plastic', head, [0.17, 0.02, 0.17]);
      const FT = K.body('floortom', { snd: 'drums' });
      for (const [x, z] of [[0.45, 0.05], [0.75, 0.05], [0.6, 0.35]]) P.b(FT, x, Y, z, 0.03, 0.14, 0.03, 'chrome', 0xc8cbd0, 1);
      P.b(FT, 0.6, Y + 0.14, 0.2, 0.42, 0.4, 0.42, 'paint', red, [0.21, 0.2, 0.21]);
      P.b(FT, 0.6, Y + 0.54, 0.2, 0.42, 0.02, 0.42, 'plastic', head, [0.21, 0.02, 0.21]);
      // シンバル(銀の棒の上に金の円)
      for (const [x, z, h, r] of [[-0.88, 0.4, 0.86, 0.18], [-0.5, -0.12, 1.28, 0.22], [0.9, -0.1, 1.16, 0.25], [0.35, -0.35, 1.36, 0.2]]) {
        const C = K.body('cymbal', { snd: 'gold_clang' });
        P.b(C, x, Y, z, 0.24, 0.02, 0.24, 'metal', 0x2a2b30, [0.12, 0.02, 0.12]);
        P.b(C, x, Y + 0.02, z, 0.03, h - 0.02, 0.03, 'chrome', 0xc8cbd0, [0.03, h / 3, 0.03]);
        discH(K, P, C, x, Y + h, z, r, r / 2, 0.025, 'gold', 0xd0a640);
      }
      const TH = K.body('throne'); P.b(TH, 0, Y, -0.5, 0.03, 0.48, 0.03, 'chrome', 0xc8cbd0, [0.03, 0.24, 0.03]);
      discH(K, P, TH, 0, Y + 0.48, -0.5, 0.2, 0.1, 0.08, 'fabric', 0x111114);
    },
    // グランドピアノ(黒・ふたは閉じて 譜面台を立てる)。正面(けんばん)が +z
    lv_piano(K, P, o) {
      const B = K.body('piano', { snd: 'piano' }), pk = 0x0b0b0d;
      for (const [x, z] of [[-0.6, 0.62], [0.6, 0.62], [-0.38, -1.4]]) P.b(B, x, 0, z, 0.12, 0.6, 0.12, 'paint', pk, [0.12, 0.3, 0.12]);
      const re = [0.75, 0.75, 0.73, 0.68, 0.58, 0.46, 0.32, 0.18, 0.04, -0.1], le = [-0.75, -0.75, -0.75, -0.75, -0.75, -0.75, -0.75, -0.74, -0.7, -0.62];
      for (let k = 0; k < re.length; k++) {
        const z1 = 0.9 - 0.26 * k, z0 = z1 - 0.26, w = re[k] - le[k], cx = (re[k] + le[k]) / 2;
        P.b(B, cx, 0.6, (z0 + z1) / 2, w, 0.32, 0.26, 'paint', pk, [0.25, 0.16, 0.26]);
        P.b(B, cx, 0.92, (z0 + z1) / 2, w, 0.03, 0.26, 'paint', 0x141416, [0.25, 0.03, 0.26]);
      }
      P.b(B, 0, 0.6, 1.05, 1.5, 0.12, 0.3, 'paint', pk, [0.25, 0.12, 0.3]);          // けんばんの台
      P.b(B, 0, 0.72, 1.06, 1.32, 0.03, 0.26, 'plastic', 0xf2efe6, [0.11, 0.03, 0.26]);   // 白いけん
      for (let k = 0; k < 12; k++) for (const dx of [-0.027, 0.027]) { if ((k * 2 + (dx > 0)) % 5 === 2) continue; P.b(B, -0.605 + k * 0.11 + dx, 0.75, 1.0, 0.03, 0.02, 0.14, 'plastic', 0x101012, 1); }
      for (const x of [-0.72, 0.72]) P.b(B, x, 0.72, 1.06, 0.06, 0.08, 0.26, 'paint', pk, 1);
      P.b(B, 0, 0.95, 0.62, 0.8, 0.32, 0.03, 'paint', pk, [0.2, 0.16, 0.03]);         // 譜面台
      P.b(B, 0, 0.95, 0.66, 0.8, 0.03, 0.05, 'paint', pk, [0.2, 0.03, 0.05]);
      P.b(B, 0, 0.98, 0.64, 0.5, 0.26, 0.005, 'paper', 0xf1ede2, [0.25, 0.13, 0.005]);
      P.b(B, 0, 0, 0.72, 0.16, 0.6, 0.06, 'paint', pk, [0.16, 0.3, 0.06]);           // ペダルの柱
      for (const x of [-0.05, 0, 0.05]) P.b(B, x, 0.04, 0.78, 0.03, 0.02, 0.08, 'gold', 0xd0a640, 1);
      const BN = K.body('piano-bench');
      for (const x of [-0.34, 0.34]) for (const z of [1.48, 1.72]) P.b(BN, x, 0, z, 0.05, 0.45, 0.05, 'paint', pk, [0.05, 0.225, 0.05]);
      P.b(BN, 0, 0.45, 1.6, 0.8, 0.08, 0.34, 'fabric', 0x111114, [0.2, 0.08, 0.17]);
    },
    // ギターのアンプ
    lv_amp(K, P, o) {
      const A = K.body('amp', { snd: 'speaker_blow' });
      P.b(A, 0, 0, 0, 0.72, 0.56, 0.3, 'plastic', 0x19191b, [0.18, 0.28, 0.3]);
      P.b(A, 0, 0.06, 0.155, 0.62, 0.38, 0.01, 'fabric', 0x4c443a, [0.155, 0.19, 0.01]);
      P.b(A, 0, 0.46, 0.155, 0.64, 0.07, 0.01, 'chrome', 0xc0c3c8, [0.16, 0.07, 0.01]);
      for (let i = 0; i < 6; i++) P.b(A, -0.25 + i * 0.1, 0.48, 0.17, 0.03, 0.03, 0.02, 'plastic', 0x0b0b0c, 1);
      P.b(A, 0.27, 0.48, 0.17, 0.02, 0.02, 0.02, 'led', 0xff4030, 1);
      P.b(A, 0, 0.56, 0, 0.22, 0.03, 0.04, 'rubber', 0x0b0b0c, 1);
    },
    // ベースのアンプ(箱+頭)
    lv_bass(K, P, o) {
      const C = K.body('bass-cab', { snd: 'speaker_blow' });
      P.b(C, 0, 0, 0, 0.66, 1.1, 0.45, 'wood', BLACK, [0.22, 0.275, 0.45]);
      for (const x of [-0.16, 0.16]) for (const y of [0.3, 0.75]) disc(K, P, C, x, y, 0.245, 0, 0.13, 0.065, 0.04, 'metal', 0x34353a, 'center');
      const H = K.body('bass-head');
      P.b(H, 0, 1.1, 0, 0.66, 0.24, 0.4, 'metal', 0x26272b, [0.22, 0.24, 0.4]);
      P.b(H, 0, 1.13, 0.205, 0.6, 0.16, 0.01, 'chrome', 0xb9bcc2, [0.2, 0.16, 0.01]);
      for (let i = 0; i < 5; i++) P.b(H, -0.22 + i * 0.09, 1.2, 0.215, 0.03, 0.03, 0.02, 'plastic', 0x0b0b0c, 1);
      P.b(H, 0.26, 1.18, 0.215, 0.03, 0.03, 0.02, 'led', 0x40a0ff, 1);
    },
    // マイクスタンド
    lv_mic(K, P, o) {
      const M = K.body('mic');
      P.b(M, 0, 0, 0, 0.3, 0.03, 0.3, 'metal', 0x1c1c1f, [0.15, 0.03, 0.15]);
      P.b(M, 0, 0.03, 0, 0.03, 1.38, 0.03, 'chrome', 0xc0c3c8, [0.03, 0.23, 0.03]);
      P.b(M, 0, 1.41, 0.12, 0.03, 0.03, 0.27, 'chrome', 0xc0c3c8, [0.03, 0.03, 0.135]);
      P.b(M, 0, 1.44, 0.22, 0.05, 0.05, 0.16, 'metal', 0x222226, 1);
      P.b(M, 0, 1.44, 0.32, 0.07, 0.07, 0.06, 'metal', 0x8a8c90, 1);
    },
    // 足もとのモニター(くさび形)
    lv_wedge(K, P, o) {
      const W = K.body('wedge', { snd: 'speaker_blow' });
      P.b(W, 0, 0, 0, 0.62, 0.2, 0.46, 'wood', BLACK, [0.31, 0.2, 0.23]);
      P.b(W, 0, 0.2, -0.1, 0.62, 0.16, 0.26, 'wood', BLACK, [0.31, 0.16, 0.26]);
      P.b(W, 0, 0.2, 0.06, 0.56, 0.06, 0.06, 'metal', 0x2c2d32, [0.28, 0.06, 0.06]);
      P.b(W, 0, 0.26, 0.0, 0.56, 0.06, 0.06, 'metal', 0x2c2d32, [0.28, 0.06, 0.06]);
    },
    // 鉄骨のトラス(横長)。o.hang = 天井から鎖でつるす(鎖の x の位置)
    lv_truss(K, P, o) {
      const w = o.w, y0 = o.y0, T = K.body('truss', o.hang ? { stick: true, landSnd: 'heavy_land' } : { landSnd: 'heavy_land' }), m = 'metal', c = 0x8f949a;
      for (const z of [-0.13, 0.13]) for (const y of [y0, y0 + 0.26]) P.b(T, 0, y, z, w, 0.04, 0.04, m, c, [0.4, 0.04, 0.04]);
      for (let x = -w / 2 + 0.1; x < w / 2; x += 0.5) {
        for (const z of [-0.13, 0.13]) P.b(T, x, y0 + 0.04, z, 0.03, 0.22, 0.03, m, c, 1);
        for (const y of [y0, y0 + 0.26]) P.b(T, x, y, 0, 0.03, 0.04, 0.22, m, c, 1);
      }
      if (o.hang) for (const x of o.hang) {
        const xx = -w / 2 + 0.1 + Math.round((x + w / 2 - 0.1) / 0.5) * 0.5;
        P.b(T, xx, y0 + 0.3, 0, 0.05, 4.5 - (y0 + 0.3), 0.05, m, 0x3a3b40, [0.05, 0.2, 0.05]);
        P.b(T, xx, y0 + 0.5, 0, 0.16, 0.2, 0.16, m, 0x1e1f22, [0.16, 0.2, 0.16]);   // 巻き上げ機
      }
      // 色つきのライト(トラスの下にぶら下がる)
      (o.lights || []).forEach(([x, z, face], i) => {
        const L = K.body('par', { stick: true, lamp: true }), col = pickc(LIGHTS, i + (o.ci || 0));
        P.b(L, x, y0 - 0.06, z, 0.03, 0.06, 0.03, m, 0x1e1f22, 1);
        P.b(L, x, y0 - 0.34, z, 0.22, 0.28, 0.22, m, 0x16161a, [0.22, 0.14, 0.22]);
        if (face) P.b(L, x, y0 - 0.32, z + 0.12, 0.18, 0.2, 0.02, 'lamp', col, 1);
        else P.b(L, x, y0 - 0.36, z, 0.18, 0.02, 0.18, 'lamp', col, 1);
      });
    },
    // トラスの塔(ステージの上に立つ)
    lv_ttower(K, P, o) {
      const T = K.body('ttower'), h = o.h, m = 'metal', c = 0x8f949a;
      P.b(T, 0, 0, 0, 0.44, 0.03, 0.44, m, 0x2a2b30, [0.22, 0.03, 0.22]);
      for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) P.b(T, x, 0.03, z, 0.04, h - 0.03, 0.04, m, c, [0.04, 0.3, 0.04]);
      for (let y = 0.4; y < h - 0.2; y += 0.5) { for (const z of [-0.13, 0.13]) P.b(T, 0, y, z, 0.22, 0.03, 0.03, m, c, 1); for (const x of [-0.13, 0.13]) P.b(T, x, y, 0, 0.03, 0.03, 0.22, m, c, 1); }
    },
    // LED の壁(奥の壁に貼る)。色の模様
    lv_led(K, P, o) {
      const F = K.body('ledwall', { stick: true, lamp: true }), w = o.w, h = o.h, c = 0.2;
      P.b(F, 0, 0, -0.02, w + 0.1, h + 0.1, 0.04, 'metal', 0x0e0e10, [0.5, 0.5, 0.04]);
      const nx = Math.round(w / c), ny = Math.round(h / c);
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const u = i / (nx - 1), v = j / (ny - 1), d = Math.hypot(u - 0.5, (v - 0.55) * 0.6);
        let col = d < 0.12 ? 0xfff0f8 : d < 0.22 ? 0xff4fae : d < 0.34 ? 0x9a4cff : (j + i) % 2 ? 0x2a3a9a : 0x223080;
        if (j === 0 || j === ny - 1) col = 0x3fb8ff;
        P.b(F, -w / 2 + (i + 0.5) * c, 0.05 + j * c, 0.01, c - 0.02, c - 0.02, 0.02, 'screen', col, 1);
      }
    },
    // 黒い幕(ひだ)。奥の壁に貼る
    lv_curtain(K, P, o) {
      const C = K.body('curtain', { stick: true }), w = o.w, h = o.h, n = Math.round(w / 0.3);
      for (let i = 0; i < n; i++) P.b(C, -w / 2 + (i + 0.5) * w / n, 0, i % 2 ? 0.03 : 0.06, w / n, h, i % 2 ? 0.06 : 0.12, 'fabric', i % 2 ? 0x141218 : 0x1c1820, [w / n, h / 6, 0.12]);
    },
    // ミラーボール(鎖でつるす)
    lv_ball(K, P, o) {
      const B = K.body('mirrorball', { stick: true, landSnd: 'glass_big' }), r = 0.3, c = 0.1, cy = o.cy;
      P.b(B, 0, cy + r, 0, 0.03, 4.5 - cy - r, 0.03, 'metal', 0x3a3b40, [0.03, 0.25, 0.03]);
      const n = 3;
      for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) for (let k = -n; k < n; k++) {
        const x = (i + 0.5) * c, y = (j + 0.5) * c, z = (k + 0.5) * c;
        if (Math.hypot(x, y, z) > r) continue;
        P.b(B, x, cy + j * c, z, c, c, c, (i * 7 + j * 3 + k * 5) % 4 ? 'chrome' : 'led', (i + j + k) % 2 ? 0xf4f6fa : 0xffd6f0, 1);
      }
    },
    // 前の柵(1枚)
    lv_barr(K, P, o) {
      const B = K.body('barrier'), w = o.w || 1.2, m = 'metal', c = 0x9aa0a6;
      for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) { P.b(B, x, 0, 0.1, 0.06, 0.03, 0.7, m, 0x6a6e74, [0.06, 0.03, 0.35]); P.b(B, x, 0.03, 0, 0.05, 1.12, 0.05, m, c, [0.05, 0.28, 0.05]); }
      P.b(B, 0, 1.15, 0, w, 0.05, 0.06, m, c, [0.3, 0.05, 0.06]);
      P.b(B, 0, 0.12, 0, w - 0.1, 0.04, 0.04, m, c, [0.3, 0.04, 0.04]);
      P.b(B, 0, 0.16, 0, w - 0.1, 0.99, 0.02, m, 0x7a8086, [0.275, 0.25, 0.02]);
    },
    // 立ち飲みのテーブル(丸い天板+コップ)
    lv_htable(K, P, o) {
      const T = K.body('htable');
      P.b(T, 0, 0, 0, 0.44, 0.03, 0.44, 'metal', 0x2a2b30, [0.22, 0.03, 0.22]);
      P.b(T, 0, 0.03, 0, 0.06, 1.02, 0.06, 'chrome', 0xb9bcc2, [0.06, 0.255, 0.06]);
      discH(K, P, T, 0, 1.05, 0, 0.34, 0.17, 0.05, 'wood', 0x2b2622);
      (o.cups || [[-0.12, 0.05, 0], [0.1, -0.08, 1], [0.05, 0.14, 2]]).forEach(([x, z, k]) => {
        const C = K.body('cup');
        if (k === 1) { P.b(C, x, 1.1, z, 0.06, 0.16, 0.06, 'bottle', 0x6a3a12, 1); P.b(C, x, 1.26, z, 0.025, 0.07, 0.025, 'bottle', 0x6a3a12, 1); }
        else P.b(C, x, 1.1, z, 0.08, 0.13, 0.08, 'plastic', k === 2 ? 0xd8333a : 0xe8e6e0, 1);
      });
    },
    // 音の卓(机+つまみと 光るつまみ+小さい画面)
    lv_mix(K, P, o) {
      const D = K.body('mixdesk');
      for (const x of [-0.65, 0.65]) for (const z of [-0.35, 0.35]) P.b(D, x, 0, z, 0.05, 0.78, 0.05, 'metal', 0x2a2b30, [0.05, 0.26, 0.05]);
      P.b(D, 0, 0.78, 0, 1.4, 0.04, 0.8, 'wood', 0x1f1d1c, [0.35, 0.04, 0.4]);
      const M = K.body('mixer', { snd: 'electric_big' });
      P.b(M, 0, 0.82, 0.05, 1.2, 0.08, 0.6, 'metal', 0x2e3036, [0.2, 0.08, 0.3]);
      P.b(M, 0, 0.82, -0.3, 1.2, 0.2, 0.12, 'metal', 0x2e3036, [0.2, 0.2, 0.12]);
      for (let i = 0; i < 10; i++) {
        const x = -0.54 + i * 0.12;
        P.b(M, x, 0.9, 0.24, 0.02, 0.02, 0.16, 'plastic', 0x111114, 1);
        P.b(M, x, 0.92, 0.28 - (i % 3) * 0.04, 0.04, 0.03, 0.03, 'plastic', 0xe6e6e6, 1);
        for (let r = 0; r < 3; r++) P.b(M, x, 0.9, -0.12 + r * 0.09, 0.035, 0.025, 0.035, 'led', pickc([0xff4a3a, 0xffc040, 0x40d0ff, 0x60ff90], i + r), 1);
      }
      for (const x of [-0.3, 0.3]) P.b(M, x, 1.02, -0.3, 0.4, 0.22, 0.03, 'screen', x < 0 ? 0x3a8aff : 0x9a5aff, [0.2, 0.11, 0.03]);
    },
    // 手前のバーカウンター(黒い天板・木の前板・光る線)と 上の物
    lv_bar(K, P, o) {
      const w = o.w || 2.6, B = K.body('counter', { snd: 'wood' });
      P.b(B, 0, 0, 0, w, 1.0, 0.5, 'wood', 0x6a4428, [0.2, 0.2, 0.25]);
      for (let i = 0; i < Math.round(w / 0.2); i++) if (Math.abs(-w / 2 + 0.1 + i * 0.2 - 0.55) > 0.5) P.b(B, -w / 2 + 0.1 + i * 0.2, 0.12, 0.265, 0.06, 0.76, 0.03, 'wood', 0x9a6a40, [0.06, 0.19, 0.03]);   // 縦の板
      // 光る冷蔵庫(ガラスの戸の中に びん)
      const FR = K.body('fridge', { stick: true, lamp: true });
      P.b(FR, 0.55, 0.12, 0.28, 0.9, 0.76, 0.06, 'lamp', 0xfff2d8, [0.3, 0.19, 0.06]);
      for (const y of [0.12, 0.48]) P.b(FR, 0.55, y, 0.34, 0.9, 0.04, 0.06, 'metal', 0x9aa0a6, [0.3, 0.04, 0.06]);
      for (let i = 0; i < 8; i++) for (const y of [0.16, 0.52]) { const Bt = K.body('fbottle', { snd: 'bottle_break' }); P.b(Bt, 0.2 + i * 0.1, y, 0.34, 0.06, 0.22, 0.06, 'bottle', pickc([0x2a8a3a, 0x9a4a12, 0x3a5aaa, 0xd8e4ea], i + (y > 0.3 ? 1 : 0)), 1); }
      const FG = K.body('fridge-glass', { shatter: true, stick: true }); P.b(FG, 0.55, 0.12, 0.38, 0.9, 0.76, 0.02, 'glass', 0xe8f6ff, 9);
      P.b(B, 0, 1.0, 0, w + 0.1, 0.06, 0.66, 'marble', 0x151517, [0.2, 0.06, 0.33]);
      P.b(B, 0, 0.92, 0.25 + 0.015, w, 0.04, 0.03, 'neon', 0xff3fa0, [0.2, 0.04, 0.03]);
      P.b(B, 0, 0.08, 0.25 + 0.015, w, 0.04, 0.03, 'neon', 0x3fb8ff, [0.2, 0.04, 0.03]);
      const top = 1.06;
      // ビールの注ぎ口
      const TP = K.body('tap', { snd: 'metal' });
      P.b(TP, 0.45, top, -0.05, 0.5, 0.02, 0.2, 'metal', 0x6a6e74, [0.25, 0.02, 0.2]);
      P.b(TP, 0.45, top + 0.02, -0.12, 0.1, 0.42, 0.1, 'chrome', 0xd0d3d8, [0.1, 0.14, 0.1]);
      P.b(TP, 0.45, top + 0.44, -0.12, 0.46, 0.08, 0.1, 'chrome', 0xd0d3d8, [0.23, 0.08, 0.1]);
      for (const x of [0.27, 0.45, 0.63]) { P.b(TP, x, top + 0.36, -0.06, 0.03, 0.08, 0.08, 'chrome', 0xd0d3d8, 1); P.b(TP, x, top + 0.52, -0.12, 0.03, 0.12, 0.03, 'plastic', pickc([0xd8333a, 0x222222, 0xe0b040], x * 10 | 0), 1); }
      // びんの列
      for (let i = 0; i < 7; i++) {
        const Bt = K.body('bottle', { snd: 'bottle_break' }), x = -1.05 + i * 0.12, h = 0.2 + (i % 3) * 0.04, col = pickc([0x2a6a3a, 0x7a3a12, 0xd8e4ea, 0x3a2a6a, 0xa0802a], i);
        P.b(Bt, x, top, -0.18, 0.08, h, 0.08, 'bottle', col, 1);
        P.b(Bt, x, top + h, -0.18, 0.03, 0.1, 0.03, 'bottle', col, 1);
      }
      // グラス(さかさ)と シェーカー
      for (let i = 0; i < 6; i++) { const G = K.body('glass', { snd: 'glass_small' }); P.b(G, -1.0 + i * 0.13, top, 0.12, 0.08, 0.12, 0.08, 'glass', 0xdff0f8, 1); }
      const SH = K.body('shaker'); P.b(SH, -0.15, top, 0.05, 0.09, 0.22, 0.09, 'chrome', 0xd8dbe0, 1); P.b(SH, -0.15, top + 0.22, 0.05, 0.06, 0.06, 0.06, 'chrome', 0xd8dbe0, 1);
      const TR = K.body('tray'); P.b(TR, 1.0, top, 0.08, 0.34, 0.03, 0.24, 'rubber', 0x1a1a1c, [0.17, 0.03, 0.24]);
      for (let i = 0; i < 3; i++) { const G = K.body('glass', { snd: 'glass_small' }); P.b(G, 0.9 + i * 0.1, top + 0.03, 0.08, 0.07, 0.15, 0.07, 'glass', 0xe8c060, 1); }
    },
    // 柱のポスター(色の模様・字なし)。柱の面に貼る
    lv_poster(K, P, o) {
      const S = K.body('poster', { stick: true }), k = o.k || 0, pal = [[0xff3fa0, 0x1a1a3a, 0xffd040], [0x3fb8ff, 0x101018, 0xff5a3a], [0xe8e4da, 0x8a2aff, 0x101010]][k % 3];
      P.b(S, 0, 0, 0.005, 0.46, 0.64, 0.01, 'paper', pal[0], [0.23, 0.32, 0.01]);
      P.b(S, 0, 0.32, 0.0125, 0.34, 0.22, 0.005, 'paper', pal[1], [0.17, 0.22, 0.005]);
      P.b(S, -0.08, 0.08, 0.0125, 0.18, 0.16, 0.005, 'paper', pal[2], 1);
    },
  },
  items: [
    // ステージ
    ['lv_stage', 0, -10.9, 0],
    ['lv_curtain', -2.8, -13.4, 0, { y: ST, w: 1.6, h: 3.35 }], ['lv_curtain', 2.8, -13.4, 0, { y: ST, w: 1.6, h: 3.35 }],
    ['lv_led', 0, -13.36, 0, { y: 1.55, w: 4.0, h: 2.25 }],
    ['lv_stack', -2.4, -8.95, 0, { y: ST }], ['lv_stack', 2.4, -8.95, 0, { y: ST }],
    ['lv_drums', 0.5, -11.6, 0, { y: ST }],
    ['lv_piano', -1.9, -10.2, 1, { y: ST }],
    ['lv_amp', 1.15, -9.3, 0, { y: ST }],
    ['lv_bass', 2.15, -9.75, 0, { y: ST }],
    ['lv_mic', -0.25, -8.78, 0, { y: ST }], ['lv_mic', 0.55, -8.72, 0, { y: ST }],
    ['lv_wedge', -0.95, -8.7, 0, { y: ST }], ['lv_wedge', 1.25, -8.7, 0, { y: ST }],
    // 鉄骨: 奥は塔の上に、前は天井から鎖で
    ['lv_ttower', -3.3, -12.95, 0, { y: ST, h: 3.0 }], ['lv_ttower', 3.3, -12.95, 0, { y: ST, h: 3.0 }],
    ['lv_truss', 0, -12.95, 0, { w: 6.9, y0: ST + 3.0, lights: [[-2.6, 0.13, 1], [-1.3, 0.13, 1], [0, 0.13, 1], [1.3, 0.13, 1], [2.6, 0.13, 1]], ci: 1 }],
    ['lv_truss', 0, -8.3, 0, { w: 6.4, y0: 3.55, hang: [-1.6, 1.6], lights: [[-2.8, 0.13, 0], [-2.0, -0.13, 0], [-1.2, 0.13, 0], [-0.4, -0.13, 0], [0.4, -0.13, 0], [1.2, 0.13, 0], [2.0, -0.13, 0], [2.8, 0.13, 0]] }],
    // 客席
    ['lv_barr', -1.8, -7.95, 0], ['lv_barr', -0.6, -7.95, 0], ['lv_barr', 0.6, -7.95, 0], ['lv_barr', 1.8, -7.95, 0],
    ['lv_ball', 0, -5.3, 0, { cy: 3.45 }],
    ['lv_htable', -1.25, -5.9, 0], ['lv_htable', 1.0, -6.4, 0, { cups: [[0.0, 0.1, 1], [-0.12, -0.06, 2], [0.13, -0.05, 0]] }],
    ['lv_mix', 1.25, -4.0, 0],
    ['lv_poster', -2.3, -6.69, 0, { y: 1.2, k: 0 }], ['lv_poster', 2.3, -6.69, 0, { y: 1.2, k: 1 }],
    ['lv_poster', -2.3, -3.09, 0, { y: 1.1, k: 2 }], ['lv_poster', 2.3, -3.09, 0, { y: 1.1, k: 0 }],
    // 手前のバーカウンター
    ['lv_bar', 0, -2.6, 0, { w: 2.8 }],
  ],
};
