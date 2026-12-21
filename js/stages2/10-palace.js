// 10面「黄金の宮殿」(v2)。さいごの面。天井の高い 金と大理石の大広間。夕方。
//   手前から: 宝箱と金の延べ棒の山 → 赤いじゅうたん → 白い大理石の柱と 金の柱(交互)・大きなシャンデリア3つ
//   → 金のつぼ → 赤いじゅうたんの階段 → 段の上の 金の玉座(だれも座っていない)・両わきの金のつぼ・赤いカーテン
//   → 奥の壁の ステンドグラス・金の日輪 / 左右の壁に 大きな鏡と 夕方の窓
//   柱(白と金)を壊すと 梁と天井とシャンデリアが落ちる。人・よろい・像は なし(飾りは 抽象的な形だけ)
//   エリア5つ: 大広間 → 宝物庫 → 玉座の間 → (宝物庫の右)鏡の間 → (鏡の間の奥)晩さん会の大食堂(さいご)
//   物の名前は ほかの面とぶつからないように 頭に pl_ をつける
const GOLD = 0xd4a640, GOLD2 = 0xb8862e, GOLDL = 0xe8c060, CREAM = 0xf2ece0, RED = 0x8a1020, RED2 = 0x6e0c18, DARKWOOD = 0x6a3a1e;
// 金の材料: 'gold'(鏡のような金属)は この部屋では暗く見えるので、つやのある塗装の金色にする
const GM = 'paint', GS = 'metal';   // GS = 柱の芯・くさり(少しこわれやすい金属の金)
const H = 5.6, JOIST = H - 0.1;   // 天井の高さ・小梁の下の高さ
const PX = [-2.05, 2.05];          // 柱の列(x)
const STAIR = { z0: -8.0, n: 4, rise: 0.2, run: 0.55, w: 3.2 }, DAIS = { z0: -10.2, z1: -12.6 };
const DAIS_Y = STAIR.n * STAIR.rise;

// 丸っぽい台(まん中の四角 + 4方の張り出しで 八角形に見せる)
function round(K, P, B, cx, y0, cz, r, h, mat, col, cell) {
  const c = cell || [0.3, Math.min(0.3, h), 0.3], q = r * 0.7, t = r - q;
  P.b(B, cx, y0, cz, q * 2, h, q * 2, mat, col, c);
  for (const s of [-1, 1]) {
    P.b(B, cx + s * (q + t / 2), y0, cz, t, h, r * 1.2, mat, col, c);
    P.b(B, cx, y0, cz + s * (q + t / 2), r * 1.2, h, t, mat, col, c);
  }
}
// 大きなつぼ(下から [半径, 高さ, 材料, 色] を積む)
function urn(K, P, x, y0, z, s, body, prof) {
  const V = K.body(body || 'pl_urn', { snd: 'ceramic_break' });
  let y = y0;
  for (const [r, h, mat, col] of prof) { round(K, P, V, x, y, z, r * s, h * s, mat, col, r * s > 0.2 ? [r * s * 0.7, Math.min(h * s, 0.3), r * s * 0.7] : 1); y += h * s; }
  return y;
}
const URN = [[0.24, 0.08, GM, GOLD], [0.16, 0.1, GM, GOLD2], [0.3, 0.12, 'ceramic', 0xc9a24a], [0.4, 0.3, 'ceramic', 0xd8b456], [0.44, 0.16, GM, GOLDL],
  [0.4, 0.26, 'ceramic', 0xd8b456], [0.3, 0.14, 'ceramic', 0xc9a24a], [0.2, 0.18, 'ceramic', 0xc9a24a], [0.27, 0.06, GM, GOLD]];

export default {
  id: 'v2-palace', no: 10,
  title: '黄金の宮殿', sub: '大広間 → 宝物庫 → 玉座の間 → 鏡の間 → 大食堂',
  color: '#8a6a1a', hp: 1.55, backdrop: 'dusk', starTime: 12,
  camera: { pos: [0, 1.7, -0.1], look: [0, 1.85, -10], fov: 66 },
  light: { sky: '#ffe2b0', ground: '#5a3a1c', skyPower: 0.62, sunPower: 0.35, sunColor: '#ffb070', sun: [0.8, 0.5, -0.4], bg: '#1c1020',
    points: [{ pos: [0, 3.1, -5.5], color: '#ffc878', power: 16, distance: 11 }, { pos: [-4.0, 3.2, -16.8], color: '#ffc070', power: 16, distance: 12 }] },
  spot: { pos: [0, 5.3, -3.0], target: [0, 0.8, -11.0], power: 85, angle: 0.85 },
  blast: 0.66,   // さいごの面は かたいので 1発を大きく
  bgm: { tempo: 88, key: 'C', mood: 'elegant' },
  props: {
    // 床の赤いじゅうたん(階段の前まで・撃つと やぶれて めくれる)
    pl_runner(K, P, o) {
      const R = K.body('pl_runner', { snd: 'soft' }), z1 = o && o.z1 != null ? o.z1 : STAIR.z0, z0 = -0.7, len = z0 - z1;
      P.b(R, 0, 0, (z0 + z1) / 2, 1.7, 0.02, len, 'fabric', RED, [0.425, 0.02, 0.4]);
      for (const x of [-0.88, 0.88]) P.b(R, x, 0, (z0 + z1) / 2, 0.06, 0.022, len, 'fabric', 0xc89a3a, [0.06, 0.022, 0.8]);
    },
    // 大理石の柱の 金の台と頭(柱を かこむ・stick)
    pl_trim(K, P, o) {
      for (const px of o.px || PX) for (const pz of o.pz) {
        const T = K.body('pl_pillartrim', { stick: true });
        P.b(T, px, 0, pz, 0.84, 0.34, 0.84, 'marble', 0x2a2220, [0.28, 0.34, 0.28]);
        P.b(T, px, 0.34, pz, 0.74, 0.07, 0.74, GM, GOLD, [0.25, 0.07, 0.25]);
        P.b(T, px, H - 0.35 - 0.62, pz, 0.72, 0.08, 0.72, GM, GOLD, [0.24, 0.08, 0.24]);
        P.b(T, px, H - 0.35 - 0.54, pz, 0.86, 0.54, 0.86, GM, GOLDL, [0.29, 0.27, 0.29]);
      }
    },
    // 金の柱(梁の下まで。名前を pillar にすると 割れる音)。下は 黒い大理石の台・まわりに 縦のみぞ
    pl_goldcol(K, P) {
      // 梁の すぐ下で止める(梁は 白い柱だけが 支える = 白い柱を壊すと 天井が ごっそり落ちる)
      const top = H - 0.35 - 0.02;
      const C = K.body('pillar');
      P.b(C, 0, 0, 0, 0.8, 0.4, 0.8, 'marble', 0x2a2220, [0.4, 0.4, 0.4]);
      P.b(C, 0, 0.4, 0, 0.66, 0.1, 0.66, GM, GOLDL, [0.33, 0.1, 0.33]);
      P.b(C, 0, 0.5, 0, 0.52, top - 1.0, 0.52, 'ceramic', GOLD, [0.26, (top - 1.0) / 8, 0.26]);   // 芯: 金色の つやのある陶器(こわれやすい)
      P.b(C, 0, top - 0.5, 0, 0.66, 0.2, 0.66, GM, GOLDL, [0.33, 0.2, 0.33]);
      P.b(C, 0, top - 0.3, 0, 0.8, 0.3, 0.8, GM, GOLD, [0.4, 0.3, 0.4]);
      const F = K.body('pl_flute', { stick: true });   // 縦のみぞ(明るい金の帯)
      for (const s of [-1, 1]) {
        P.b(F, s * 0.275, 0.5, 0, 0.03, top - 1.0, 0.12, GM, GOLDL, [0.03, (top - 1.0) / 4, 0.12]);
        P.b(F, 0, 0.5, s * 0.275, 0.12, top - 1.0, 0.03, GM, GOLDL, [0.12, (top - 1.0) / 4, 0.03]);
      }
    },
    // 天井の 金のふち(小梁の下に くっつく)
    pl_coffer(K, P, o) {
      for (const z of o.js) { const G = K.body('pl_coffer', { stick: true }); K.box(G, o.x0 != null ? o.x0 : -2.6, JOIST - 0.1, z - 0.16, o.x1 != null ? o.x1 : 2.6, JOIST, z + 0.16, GM, GOLD2, [0.8, 0.1, 0.32]); }
    },
    // 大きなシャンデリア(金の輪+ろうそくの明かり+クリスタルのしずく)。小梁から くさりで つるす
    pl_chandelier(K, P, o) {
      const C = K.body('pl_chandelier', { stick: true, lamp: true, landSnd: 'chandelier', snd: 'glass_small' }), top = JOIST;
      const rs = o.rings, ch = o.chain || 0.6, L = rs.length * 0.32 + 0.1;
      P.b(C, 0, top - 0.12, 0, 0.5, 0.12, 0.5, GM, GOLD, [0.25, 0.12, 0.25]);
      P.b(C, 0, top - ch, 0, 0.12, ch - 0.12, 0.12, GS, GOLD2, [0.12, 0.2, 0.12]);   // 太めのくさり(ここを切ると 全部落ちる)
      P.b(C, 0, top - ch / 2 - 0.08, 0, 0.2, 0.16, 0.2, GM, GOLDL, [0.2, 0.16, 0.2]);
      const y0 = top - ch;
      for (let y = y0 - L, k = 0; y < y0 - 0.22 - 1e-6; y += 0.16, k++) P.b(C, 0, y, 0, 0.16, Math.min(0.16, y0 - 0.22 - y), 0.16, k % 2 ? GM : 'bottle', k % 2 ? GOLD : 0xfff4e0, 1);   // まん中の棒(金とクリスタル)
      P.b(C, 0, y0 - 0.22, 0, 0.6, 0.22, 0.6, GM, GOLDL, [0.3, 0.22, 0.3]);
      P.b(C, 0, y0 - L - 0.24, 0, 0.24, 0.24, 0.24, 'lamp', 0xffdc9a, 1);   // 下の 光る大きなクリスタル
      P.b(C, 0, y0 - L - 0.42, 0, 0.16, 0.18, 0.16, 'bottle', 0xfff4e0, 1);
      for (let k = 0; k < rs.length; k++) {
        const r = rs[k], y = y0 - L + 0.15 + k * 0.32;
        P.b(C, 0, y, 0, r * 2, 0.06, 0.06, GM, GOLD, [0.3, 0.06, 0.06]);
        P.b(C, 0, y, 0, 0.06, 0.06, r * 2, GM, GOLD, [0.06, 0.06, 0.3]);
        for (const s of [-1, 1]) {
          P.b(C, 0, y, s * r, r * 1.42, 0.06, 0.06, GM, GOLD, [0.3, 0.06, 0.06]);
          P.b(C, s * r, y, 0, 0.06, 0.06, r * 1.42, GM, GOLD, [0.06, 0.06, 0.3]);
        }
        const n = Math.round(r * 11);
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, ax = Math.abs(x) > Math.abs(z);
          const px = ax ? Math.sign(x) * r : Math.max(-r * 0.71, Math.min(r * 0.71, x)), pz = ax ? Math.max(-r * 0.71, Math.min(r * 0.71, z)) : Math.sign(z) * r;
          P.b(C, px, y + 0.06, pz, 0.07, 0.05, 0.07, GM, GOLDL, 1);
          P.b(C, px, y + 0.11, pz, 0.06, 0.15, 0.06, 'lamp', 0xfff0c8, 1);
          P.b(C, px, y - 0.2, pz, 0.04, 0.2, 0.04, 'glass', 0xf4f8ff, 1);
          P.b(C, px, y - 0.3, pz, 0.06, 0.1, 0.06, i % 2 ? 'bottle' : 'led', i % 2 ? 0xfff0d8 : 0xfff6e4, 1);   // しずく(ひとつおきに きらっと光る)
        }
      }
    },
    // 階段(赤いじゅうたん・白い大理石の両はし・金の段鼻)と 段の上の台
    pl_stairs(K, P) {
      const { z0, n, rise, run, w } = STAIR, cw = 1.9, sw = (w - cw) / 2;
      for (let k = 0; k <= n; k++) {
        const last = k === n, zf = z0 - k * run, zb = last ? DAIS.z1 : zf - run, d = zf - zb, h = last ? DAIS_Y : (k + 1) * rise, zc = (zf + zb) / 2;
        const S = K.body('pl_step', { snd: 'marble_crack' });
        for (const s of [-1, 1]) P.b(S, s * (cw / 2 + sw / 2), 0, zc, sw, h, d, 'marble', CREAM, [sw / 2, h, Math.min(d, 0.6)]);
        const Cp = K.body('pl_stepcarpet', { snd: 'soft' });
        P.b(Cp, 0, 0, zc, cw, h, d, 'fabric', last ? RED2 : RED, [cw / 3, h, Math.min(d, 0.6)]);
        // 金の段鼻(前のふち)と じゅうたんを押さえる 金の棒
        const N = K.body('pl_nosing', { stick: true, snd: 'gold_clang' });
        for (const s of [-1, 1]) P.b(N, s * (cw / 2 + sw / 2), h, zf - 0.04, sw, 0.03, 0.08, GM, GOLD, [sw / 2, 0.03, 0.08]);
        P.b(N, 0, h, zf - 0.04, cw, 0.03, 0.05, GM, GOLDL, [cw / 3, 0.03, 0.05]);
      }
    },
    // 金の玉座(だれも座っていない)。前 = +z。赤いビロードの座面と背もたれ・宝石
    pl_throne(K, P) {
      const T = K.body('pl_throne', { snd: 'gold_clang' });
      for (const x of [-0.5, 0.5]) for (const z of [-0.32, 0.32]) P.b(T, x, 0, z, 0.16, 0.45, 0.16, GS, GOLD, [0.16, 0.225, 0.16]);
      P.b(T, 0, 0.45, 0, 1.24, 0.14, 0.92, GS, GOLD, [0.31, 0.14, 0.31]);
      P.b(T, 0, 0.45, 0.47, 1.24, 0.06, 0.02, GM, GOLDL, [0.31, 0.06, 0.02]);
      // ひじかけ(先が くるっと 大きい)
      for (const s of [-1, 1]) {
        P.b(T, s * 0.55, 0.59, -0.02, 0.14, 0.42, 0.78, GS, GOLD, [0.14, 0.21, 0.26]);
        P.b(T, s * 0.55, 1.01, 0.26, 0.2, 0.16, 0.26, GM, GOLDL, [0.2, 0.16, 0.26]);
      }
      // 背もたれ: 両はしの太い柱 + 上の帯 + 段々の冠
      for (const s of [-1, 1]) P.b(T, s * 0.53, 0.59, -0.38, 0.18, 2.0, 0.16, GS, GOLD, [0.18, 0.4, 0.16]);
      P.b(T, 0, 2.39, -0.38, 1.24, 0.2, 0.16, GS, GOLD, [0.31, 0.2, 0.16]);
      P.b(T, 0, 0.59, -0.42, 0.88, 1.8, 0.08, GS, GOLD2, [0.29, 0.36, 0.08]);
      P.b(T, 0, 2.59, -0.38, 0.92, 0.16, 0.14, GM, GOLDL, [0.31, 0.16, 0.14]);
      P.b(T, 0, 2.75, -0.38, 0.56, 0.18, 0.12, GS, GOLD, [0.28, 0.18, 0.12]);
      P.b(T, 0, 2.93, -0.38, 0.2, 0.2, 0.1, GM, GOLDL, 1);
      for (const s of [-1, 1]) P.b(T, s * 0.53, 2.59, -0.38, 0.22, 0.22, 0.2, GM, GOLDL, 1);   // 柱の上の 玉
      const V = K.body('pl_velvet', { snd: 'soft' });
      P.b(V, 0, 0.59, 0.02, 0.96, 0.16, 0.78, 'fabric', 0xa0142a, [0.32, 0.16, 0.26]);
      P.b(V, 0, 0.75, -0.33, 0.84, 1.5, 0.06, 'fabric', 0xa0142a, [0.28, 0.3, 0.06]);
      // 宝石(赤・青・緑のつやのある石)
      const G = K.body('pl_gem', { stick: true, snd: 'glass_small' });
      P.b(G, 0, 2.62, -0.3, 0.12, 0.12, 0.04, 'paint', 0xc0102a, 1);
      for (const s of [-1, 1]) { P.b(G, s * 0.53, 1.6, -0.29, 0.08, 0.1, 0.03, 'paint', 0x1a3ab0, 1); P.b(G, s * 0.24, 2.45, -0.29, 0.07, 0.07, 0.03, 'paint', 0x149a50, 1); }
      // 足もとの 赤いクッションの台
      const F = K.body('pl_footstool', { snd: 'soft' });
      P.b(F, 0, 0, 0.75, 0.6, 0.1, 0.34, GM, GOLD, [0.3, 0.1, 0.34]);
      P.b(F, 0, 0.1, 0.75, 0.52, 0.1, 0.3, 'fabric', 0xa0142a, [0.26, 0.1, 0.3]);
    },
    // 金の大きなつぼ(床か 段の上に置く)
    pl_urn(K, P, o) { urn(K, P, 0, 0, 0, o.s || 1.4, 'pl_urn', URN); },
    // 赤いカーテン(奥の壁に貼る・ひだ + 金のふさ)。x0〜x1 の はば、y0 から 天井まで
    pl_curtain(K, P, o) {
      const y0 = o.y0, y1 = H - 0.15, n = Math.round((o.x1 - o.x0) / 0.24), pw = (o.x1 - o.x0) / n;
      const C = K.body('pl_curtain', { stick: true, snd: 'soft' });
      for (let i = 0; i < n; i++) { const deep = i % 2 === 0; P.b(C, o.x0 + (i + 0.5) * pw, y0, deep ? 0.08 : 0.05, pw, y1 - y0, deep ? 0.16 : 0.1, 'fabric', deep ? RED : RED2, [pw, (y1 - y0) / 5, deep ? 0.16 : 0.1]); }
      const T = K.body('pl_tieback', { stick: true });
      P.b(T, (o.x0 + o.x1) / 2, y0 + 1.6, 0.2, o.x1 - o.x0 + 0.04, 0.12, 0.08, GM, GOLD, [0.25, 0.12, 0.08]);
      P.b(T, (o.x0 + o.x1) / 2 + (o.x0 < 0 ? 0.3 : -0.3), y0 + 1.36, 0.2, 0.1, 0.24, 0.08, GM, GOLDL, 1);   // ふさ
    },
    // 天井ぎわの 赤い垂れ幕(横いっぱい・下に 金のふち)
    pl_valance(K, P, o) {
      const V = K.body('pl_valance', { stick: true, snd: 'soft' }), w = o.w, y1 = H - 0.15;
      P.b(V, 0, y1 - 0.5, 0.17, w, 0.5, 0.1, 'fabric', RED, [w / 8, 0.25, 0.1]);
      P.b(V, 0, y1 - 0.58, 0.17, w, 0.08, 0.12, GM, GOLD, [w / 8, 0.08, 0.12]);
    },
    // ステンドグラス(奥の壁・上が丸い窓。色の板が光る。縦の帯ごとに 割れる)+ 金のわく
    pl_stained(K, P, o) {
      const w = o.w, c = 0.24, nx = Math.round(w / c), cw = w / nx, y0 = o.y0, ny = o.ny;
      const PAL = [0xf2c040, 0xd02a2a, 0x2a56c8, 0x2aa060, 0x8a3ac0, 0xf08a2a];
      const F = K.body('pl_leadframe', { stick: true });
      P.b(F, 0, y0 - 0.1, 0.04, w + 0.24, 0.1, 0.08, GM, GOLD, [0.3, 0.1, 0.08]);
      for (const s of [-1, 1]) P.b(F, s * (w / 2 + 0.06), y0, 0.04, 0.12, ny * c * 0.78, 0.08, GM, GOLD, [0.12, 0.4, 0.08]);
      for (let i = 0; i < nx; i++) {
        const xc = -w / 2 + (i + 0.5) * cw, u = Math.abs(xc) / (w / 2), rows = Math.max(2, Math.round(ny * Math.sqrt(Math.max(0, 1 - u * u * 0.9))));
        const G = K.body('pl_stained', { shatter: true, stick: true, snd: 'glass_big' });
        for (let j = 0; j < rows; j++) {
          const yc = y0 + j * c, dx = xc / (w / 2), dy = (j - ny * 0.55) / ny, rr = Math.hypot(dx, dy * 1.4);
          const col = rr < 0.22 ? PAL[0] : PAL[1 + (Math.floor(rr * 6) + (i % 2)) % 5];
          P.b(G, xc, yc, 0.02, cw - 0.03, c - 0.03, 0.03, 'screen', col, 1);
        }
        P.b(F, xc, y0 + rows * c - 0.03, 0.04, cw, 0.08, 0.08, GM, GOLD, 1);   // 上の丸いわく(段々)
      }
    },
    // 大きな鏡(横の壁に貼る・金のわく・裏は銀・おもてのガラスは 一度に割れる)。前 = +z
    pl_mirror(K, P, o) {
      const w = o.w, h = o.h, y0 = o.y0;
      const F = K.body('pl_mirrorframe', { stick: true, snd: 'gold_clang' });
      P.b(F, 0, y0 - 0.14, 0.05, w + 0.28, 0.14, 0.1, GM, GOLD, [0.35, 0.14, 0.1]);
      P.b(F, 0, y0 + h, 0.05, w + 0.28, 0.14, 0.1, GM, GOLD, [0.35, 0.14, 0.1]);
      for (const s of [-1, 1]) P.b(F, s * (w / 2 + 0.07), y0, 0.05, 0.14, h, 0.1, GM, GOLD, [0.14, 0.4, 0.1]);
      P.b(F, 0, y0 + h + 0.14, 0.05, 0.5, 0.22, 0.08, GM, GOLDL, [0.25, 0.22, 0.08]);   // 上の 飾り
      const B = K.body('pl_mirrorback', { stick: true });
      P.b(B, 0, y0, 0.015, w, h, 0.03, 'chrome', 0xe8ecf0, [w / 3, h / 4, 0.03]);
      const G = K.body('pl_mirrorglass', { shatter: true, stick: true, snd: 'glass_big' });
      P.b(G, 0, y0, 0.04, w, h, 0.02, 'glass', 0xf4f8ff, [0.15, 0.15, 0.15]);
    },
    // 横の壁の 金の帯(腰の高さと 上の高さ)
    pl_wallrail(K, P, o) {
      for (const y of [1.0, 3.6]) { const R = K.body('pl_rail', { stick: true }); P.b(R, 0, y, 0.03, o.len, 0.08, 0.06, GM, GOLD, [1.0, 0.08, 0.06]); }
    },
    // 宝箱(ふたが開いて 金貨と宝石があふれる)。前 = +z
    pl_chest(K, P) {
      const C = K.body('pl_chest', { snd: 'wood' }), w = 0.74, d = 0.46, h = 0.38;   // 手前で 大きすぎないように 小ぶり
      P.b(C, 0, 0, 0, w, h, d, 'wood', DARKWOOD, [0.25, 0.25, 0.31]);
      const B = K.body('pl_chestband', { stick: true, snd: 'gold_clang' });
      for (const x of [-0.22, 0.22]) P.b(B, x, 0, d / 2, 0.06, h, 0.03, GM, GOLD, [0.06, 0.19, 0.03]);
      P.b(B, 0, h - 0.05, d / 2, w, 0.05, 0.03, GM, GOLD, [0.25, 0.05, 0.03]);
      P.b(B, 0, h - 0.19, d / 2 + 0.015, 0.09, 0.11, 0.03, GM, GOLDL, 1);   // 錠前
      // ふた(うしろに 立てて開いている)
      const L = K.body('pl_chestlid', { snd: 'wood' });
      P.b(L, 0, h, -d / 2 + 0.035, w, 0.38, 0.07, 'wood', DARKWOOD, [0.25, 0.19, 0.07]);
      P.b(L, 0, h, -d / 2 + 0.075, w, 0.05, 0.01, GM, GOLD, [0.25, 0.05, 0.01]);
      // 中の 金貨の山(段々に小さく)と 宝石
      const G = K.body('pl_coins', { snd: 'gold_clang' });
      P.b(G, 0, h, 0.03, w - 0.08, 0.07, d - 0.13, GM, GOLDL, [0.18, 0.07, 0.17]);
      P.b(G, 0, h + 0.07, 0.03, w - 0.24, 0.07, d - 0.24, GM, GOLD, [0.18, 0.07, 0.12]);
      P.b(G, 0.04, h + 0.14, 0.03, 0.22, 0.06, 0.14, GM, GOLDL, [0.11, 0.06, 0.14]);
      const J = K.body('pl_jewels', { snd: 'glass_small' });
      for (const [x, z, c] of [[-0.22, 0.09, 0xc0102a], [0.22, -0.04, 0x1a3ab0], [-0.09, -0.07, 0x149a50], [0.26, 0.12, 0x8a2ac0]]) P.b(J, x, h + 0.07, z, 0.07, 0.06, 0.07, 'paint', c, 1);
    },
    // 床にこぼれた 金貨(低い山)
    pl_coinpile(K, P, o) {
      const G = K.body('pl_coinpile', { snd: 'gold_clang' }), r = o.r || 0.5;
      P.b(G, 0, 0, 0, r * 2, 0.05, r * 1.4, GM, GOLDL, [0.2, 0.05, 0.2]);
      P.b(G, 0, 0.05, 0, r * 1.3, 0.05, r * 0.9, GM, GOLD, [0.2, 0.05, 0.2]);
      P.b(G, 0, 0.1, 0, r * 0.6, 0.05, r * 0.4, GM, GOLDL, [0.2, 0.05, 0.2]);
    },
    // 金の延べ棒の山(ピラミッドに積む・1本ずつ 飛ぶ)
    pl_bars(K, P, o) {
      const bw = 0.3, bh = 0.1, bd = 0.15, rows = o.rows || 4;
      for (let k = 0; k < rows; k++) {
        const nx = rows - k, nz = Math.max(1, (o.deep || 3) - k);
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          const B = K.body('pl_bar', { snd: 'gold_clang' });
          const x = (i - (nx - 1) / 2) * bw, z = (j - (nz - 1) / 2) * bd;
          P.b(B, x, k * bh, z, bw - 0.02, bh, bd - 0.01, GM, (i + j + k) % 2 ? GOLD : GOLDL, 1);
        }
      }
    },
    // ---- 宝物庫 ----
    // 壁の 金の棚(3段・金の さかずき・かんむり・宝石の箱)。前 = +z
    pl_vshelf(K, P, o) {
      const w = o.w || 2.0, d = 0.5, F = K.body('pl_vshelf', { snd: 'wood' });
      P.b(F, 0, 0, -d / 2 + 0.03, w, 2.4, 0.06, 'wood', DARKWOOD, [w / 4, 0.4, 0.06]);
      for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) P.b(F, x, 0, 0, 0.08, 2.4, d, 'wood', 0x5a2e16, [0.08, 0.4, d]);
      for (let k = 0; k < 4; k++) {
        const y = 0.1 + k * 0.72, S = K.body('pl_vboard', { stick: true, snd: 'wood' });
        P.b(S, 0, y, 0.01, w - 0.16, 0.05, d - 0.08, 'wood', 0x7a4424, [w / 4, 0.05, d / 2]);
        P.b(S, 0, y + 0.05 - 0.012, d / 2 - 0.05, w - 0.16, 0.03, 0.03, GM, GOLD, [w / 4, 0.03, 0.03]);
        if (k === 3) break;
        for (let m = 0; m < 3; m++) {
          const x = -w / 2 + 0.38 + m * (w - 0.76) / 2, kind = (k + m) % 3;
          if (kind === 0) {   // 金の さかずき
            const C = K.body('pl_cup', { snd: 'gold_clang' }), yb = y + 0.05;
            P.b(C, x, yb, 0, 0.16, 0.03, 0.16, GM, GOLD, 1); P.b(C, x, yb + 0.03, 0, 0.05, 0.16, 0.05, GM, GOLDL, 1);
            P.b(C, x, yb + 0.19, 0, 0.18, 0.06, 0.18, GM, GOLD, 1); P.b(C, x, yb + 0.25, 0, 0.24, 0.12, 0.24, GM, GOLDL, [0.12, 0.12, 0.12]);
            P.b(C, x, yb + 0.31, 0.12 - 0.006, 0.06, 0.05, 0.02, 'paint', 0xc0102a, 1);
          } else if (kind === 1) {   // かんむり(金の輪+とがった先+宝石)。赤い台の上
            const C = K.body('pl_crown', { snd: 'gold_clang' }), yb = y + 0.05;
            P.b(C, x, yb, 0, 0.34, 0.08, 0.34, 'fabric', 0x8a1020, [0.17, 0.08, 0.17]);
            const r = 0.13;
            P.b(C, x, yb + 0.08, r - 0.02, r * 2, 0.1, 0.04, GM, GOLD, 1); P.b(C, x, yb + 0.08, -r + 0.02, r * 2, 0.1, 0.04, GM, GOLD, 1);
            P.b(C, x - r + 0.02, yb + 0.08, 0, 0.04, 0.1, r * 2 - 0.08, GM, GOLD, 1); P.b(C, x + r - 0.02, yb + 0.08, 0, 0.04, 0.1, r * 2 - 0.08, GM, GOLD, 1);
            for (const [dx, dz] of [[-r + 0.02, r - 0.02], [r - 0.02, r - 0.02], [-r + 0.02, -r + 0.02], [r - 0.02, -r + 0.02], [0, r - 0.02], [0, -r + 0.02]]) P.b(C, x + dx, yb + 0.18, dz, 0.04, 0.08, 0.04, GM, GOLDL, 1);
            P.b(C, x, yb + 0.1, r + 0.004 - 0.012, 0.05, 0.05, 0.03, 'paint', 0x1a3ab0, 1);
          } else {   // 宝石の 小箱(黒い ビロード+色の 石)
            const C = K.body('pl_gembox', { snd: 'glass_small' }), yb = y + 0.05;
            P.b(C, x, yb, 0, 0.36, 0.1, 0.24, 'fabric', 0x1a1418, [0.18, 0.1, 0.24]);
            for (let g = 0; g < 4; g++) P.b(C, x - 0.12 + g * 0.08, yb + 0.1, 0, 0.05, 0.05, 0.05, 'paint', [0xc0102a, 0x149a50, 0x1a3ab0, 0x8a2ac0][g], 1);
          }
        }
      }
    },
    // ガラスの 宝石ケース(金の台+細かく 割れる ガラス+中の 宝石)
    pl_jewelcase(K, P, o) {
      const w = 1.1, d = 0.6, hb = 0.9, hg = 0.5, B = K.body('pl_jcase', { snd: 'wood' });
      P.b(B, 0, 0, 0, w, hb, d, 'wood', DARKWOOD, [w / 3, hb / 3, d / 2]);
      P.b(B, 0, 0.12, d / 2 - 0.012 + 0.006, w - 0.2, hb - 0.3, 0.024, GM, GOLD, [w / 3, 0.3, 0.024]);
      P.b(B, 0, hb, 0, w - 0.04, 0.03, d - 0.04, 'fabric', 0x1a1830, [w / 3, 0.03, d / 2]);
      const J = K.body('pl_gems', { snd: 'glass_small' });
      for (let g = 0; g < 7; g++) P.b(J, -w / 2 + 0.16 + g * (w - 0.32) / 6, hb + 0.03, (g % 2 ? 0.1 : -0.08), 0.08, 0.07 + (g % 3) * 0.02, 0.08, g % 2 ? 'paint' : 'bottle', [0xc0102a, 0x1a3ab0, 0x149a50, 0x8a2ac0, 0xf2c040, 0xe8f4ff, 0xc0102a][g], 1);
      P.b(J, 0, hb + 0.03, 0, 0.22, 0.03, 0.22, GM, GOLD, 1); P.b(J, 0, hb + 0.06, 0, 0.12, 0.12, 0.12, 'bottle', 0xe8f4ff, 1);   // まん中の 大きな ダイヤ
      const G = K.body('pl_jglass', { shatter: true, stick: true, snd: 'glass_big' });
      const gc = [0.1, 0.1, 0.02];
      P.b(G, 0, hb, d / 2 - 0.02, w, hg + 0.03, 0.02, 'glass', 0xe8f4fa, gc); P.b(G, 0, hb, -d / 2 + 0.02, w, hg + 0.03, 0.02, 'glass', 0xe8f4fa, gc);
      P.b(G, -w / 2 + 0.01, hb, 0, 0.02, hg + 0.03, d - 0.06, 'glass', 0xe8f4fa, [0.02, 0.1, 0.1]); P.b(G, w / 2 - 0.01, hb, 0, 0.02, hg + 0.03, d - 0.06, 'glass', 0xe8f4fa, [0.02, 0.1, 0.1]);
      P.b(G, 0, hb + 0.03 + hg, 0, w, 0.02, d, 'glass', 0xe8f4fa, [0.1, 0.02, 0.1]);
    },
    // 壁の たいまつ(金の 受け+光る 火)
    pl_torch(K, P, o) {
      const T = K.body('pl_torch', { stick: true, lamp: true, snd: 'metal' });
      P.b(T, 0, 1.9, 0.02, 0.12, 0.3, 0.08, GM, GOLD2, 1);
      P.b(T, 0, 2.1, 0.12, 0.08, 0.3, 0.1, GM, GOLD, 1);
      P.b(T, 0, 2.4, 0.12, 0.16, 0.08, 0.16, GM, GOLDL, 1);
      P.b(T, 0, 2.48, 0.12, 0.12, 0.16, 0.12, 'lamp', 0xffa040, 1); P.b(T, 0, 2.64, 0.12, 0.06, 0.1, 0.06, 'lamp', 0xffd070, 1);
    },

    // ===== 鏡の間(エリア4) =====
    // 金の 燭台(高い 台・5本の ろうそくの 明かり)
    pl_candela(K, P, o) {
      const S = K.body('pl_candela', { snd: 'gold_clang', landSnd: 'heavy_land' });
      round(K, P, S, 0, 0, 0, 0.28, 0.1, 'marble', 0x2a2220);
      P.b(S, 0, 0.1, 0, 0.1, 1.6, 0.1, GM, GOLD, [0.1, 0.4, 0.1]);
      P.b(S, 0, 0.7, 0, 0.2, 0.14, 0.2, GM, GOLDL, 1);
      P.b(S, 0, 1.7, 0, 0.9, 0.06, 0.08, GM, GOLD, [0.3, 0.06, 0.08]);
      P.b(S, 0, 1.7, 0, 0.08, 0.06, 0.9, GM, GOLD, [0.08, 0.06, 0.3]);
      const L = K.body('pl_candles', { stick: true, lamp: true });
      for (const [x, z] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) { P.b(L, x, 1.76, z, 0.06, 0.2, 0.06, 'ceramic', 0xfff4e0, 1); P.b(L, x, 1.96, z, 0.04, 0.07, 0.04, 'lamp', 0xffb050, 1); }
    },
    // 金の脚の 台(大理石の 天板・上に ガラスの 花びんと 金の 置き時計)。前 = +z
    pl_console(K, P, o) {
      const w = o.w || 1.4, T = K.body('pl_console', { snd: 'gold_clang' });
      for (const sx of [-1, 1]) { P.b(T, sx * (w / 2 - 0.08), 0, 0.1, 0.1, 0.82, 0.1, GM, GOLD, [0.1, 0.27, 0.1]); P.b(T, sx * (w / 2 - 0.08), 0, -0.15, 0.1, 0.82, 0.1, GM, GOLD, [0.1, 0.27, 0.1]); }
      P.b(T, 0, 0.62, 0.13, w - 0.1, 0.2, 0.06, GM, GOLDL, [0.35, 0.2, 0.06]);
      P.b(T, 0, 0.82, 0, w, 0.06, 0.5, 'marble', 0xf0e8dc, [0.35, 0.06, 0.25]);
      const V = K.body('pl_gvase', { shatter: true, snd: 'glass_fine' });
      P.b(V, -w / 4, 0.88, 0, 0.16, 0.06, 0.16, 'glass', 0xe8f4ff, 1); P.b(V, -w / 4, 0.94, 0, 0.22, 0.26, 0.22, 'glass', 0xd8ecff, 1); P.b(V, -w / 4, 1.2, 0, 0.12, 0.12, 0.12, 'glass', 0xe8f4ff, 1);
      const C = K.body('pl_clock', { snd: 'gold_clang' }), cx = w / 4;
      P.b(C, cx, 0.88, 0, 0.3, 0.08, 0.18, GM, GOLD, 1); P.b(C, cx, 0.96, 0, 0.22, 0.3, 0.14, GM, GOLDL, [0.22, 0.15, 0.14]);
      P.b(C, cx, 1.04, 0.075, 0.14, 0.14, 0.012, 'ceramic', 0xfaf6ee, 1); P.b(C, cx, 1.26, 0, 0.1, 0.1, 0.1, GM, GOLD, 1);
    },
    // ---- 鏡の間の 小物 ----
    // 赤い ビロードの 長いす(金の 脚・ふちに 金の 帯)。長い向きが x
    pl_bench(K, P, o) {
      const w = o.w || 1.1, L = K.body('pl_benchlegs', { snd: 'gold_clang' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(L, sx * (w / 2 - 0.08), 0, sz * 0.15, 0.07, 0.3, 0.07, GM, GOLD, [0.07, 0.3, 0.07]);
      P.b(L, 0, 0.26, 0, w, 0.06, 0.44, GM, GOLD, [w / 3, 0.06, 0.22]);
      const S = K.body('pl_benchseat', { snd: 'soft' });
      P.b(S, 0, 0.32, 0, w - 0.04, 0.13, 0.4, 'fabric', RED, [w / 3, 0.13, 0.2]);
      for (let i = 1; i < 4; i++) P.b(S, -w / 2 + i * w / 4, 0.45, 0, 0.03, 0.012, 0.36, 'fabric', RED2, 1);   // ボタンの みぞ
    },
    // まるい 腰かけ(赤い 布の 八角・金の 帯)
    pl_pouf(K, P, o) {
      const B = K.body('pl_poufbase', { snd: 'gold_clang' }); round(K, P, B, 0, 0, 0, 0.42, 0.1, GM, GOLD);
      const S = K.body('pl_pouf', { snd: 'soft' }); round(K, P, S, 0, 0.1, 0, 0.45, 0.3, 'fabric', RED);
      round(K, P, S, 0, 0.4, 0, 0.36, 0.05, 'fabric', RED2, 1);
      P.b(S, 0, 0.45, 0, 0.1, 0.03, 0.1, GM, GOLDL, 1);
    },
    // 金の 柱と 赤い つなの 柵
    pl_rope(K, P, o) {
      const n = o.n || 2, sp = o.sp || 1.1, x0 = -(n - 1) * sp / 2;
      for (let i = 0; i < n; i++) {
        const S = K.body('pl_post', { snd: 'gold_clang' }), x = x0 + i * sp;
        round(K, P, S, x, 0, 0, 0.14, 0.04, GM, GOLD, 1);
        P.b(S, x, 0.04, 0, 0.05, 0.86, 0.05, GM, GOLD, [0.05, 0.29, 0.05]);
        P.b(S, x, 0.9, 0, 0.1, 0.08, 0.1, GM, GOLDL, 1);
        if (i < n - 1) { const R = K.body('pl_rope', { stick: true, snd: 'soft' }); P.b(R, x + sp / 2, 0.8, 0, sp - 0.04, 0.06, 0.06, 'fabric', RED, [sp / 2, 0.06, 0.06]); }
      }
    },
    // ===== 晩さん会の 大食堂(エリア5) =====
    // ---- 大食堂の 小物 ----
    // ワインを 冷やす 金の 台(細い 脚・金の おけ・びん2本)
    pl_wine(K, P, o) {
      const S = K.body('pl_winestand', { snd: 'gold_clang' });
      round(K, P, S, 0, 0, 0, 0.2, 0.04, GM, GOLD, 1);
      P.b(S, 0, 0.04, 0, 0.05, 0.7, 0.05, GM, GOLD, [0.05, 0.35, 0.05]);
      round(K, P, S, 0, 0.74, 0, 0.2, 0.26, GM, GOLDL, 1);
      for (const [x, c] of [[-0.06, 0x2a3a1a], [0.07, 0x5a1a20]]) { const B = K.body('bottle', { stick: true, snd: 'bottle_break' }); P.b(B, x, 0.9, 0, 0.08, 0.26, 0.08, 'bottle', c, 1); P.b(B, x, 1.16, 0, 0.035, 0.09, 0.035, GM, GOLD, 1); }
    },
    // 給仕の ワゴン(金の わく・2段・上に 銀の ふたの 皿と ポット)
    pl_cart(K, P, o) {
      const C = K.body('pl_cart', { snd: 'gold_clang' });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.b(C, sx * 0.36, 0, sz * 0.22, 0.04, 0.86, 0.04, GM, GOLD, [0.04, 0.29, 0.04]);
      for (const y of [0.22, 0.82]) P.b(C, 0, y, 0, 0.8, 0.04, 0.52, 'wood', DARKWOOD, [0.4, 0.04, 0.26]);
      const D = K.body('pl_cloche', { snd: 'metal' });
      P.b(D, -0.16, 0.86, 0, 0.32, 0.02, 0.32, 'chrome', 0xd8dce4, 1); P.b(D, -0.16, 0.88, 0, 0.26, 0.14, 0.26, 'chrome', 0xd8dce4, [0.26, 0.14, 0.26]); P.b(D, -0.16, 1.02, 0, 0.05, 0.04, 0.05, 'chrome', 0xd8dce4, 1);
      const T = K.body('pl_teapot', { snd: 'ceramic_break' });
      P.b(T, 0.2, 0.86, 0, 0.18, 0.18, 0.16, 'ceramic', 0xfaf6ee, 1); P.b(T, 0.32, 0.92, 0, 0.08, 0.04, 0.04, 'ceramic', 0xfaf6ee, 1); P.b(T, 0.2, 1.04, 0, 0.08, 0.04, 0.08, GM, GOLD, 1);
    },
    // 長い 食卓(白い布・赤い帯・金の皿・グラス・ワインの びん・燭台)。長い向きが z
    pl_btable(K, P, o) {
      const len = o.len || 5.0, w = o.w || 1.4, T = K.body('pl_btable', { snd: 'wood' });
      for (const z of [-len / 2 + 0.3, 0, len / 2 - 0.3]) for (const sx of [-1, 1]) P.b(T, sx * (w / 2 - 0.12), 0, z, 0.12, 0.72, 0.12, 'wood', DARKWOOD, [0.12, 0.24, 0.12]);
      P.b(T, 0, 0.72, 0, w, 0.06, len, 'wood', DARKWOOD, [0.35, 0.06, 0.5]);
      const Cl = K.body('pl_cloth', { snd: 'soft' });
      P.b(Cl, 0, 0.78, 0, w + 0.1, 0.02, len + 0.1, 'fabric', 0xf6f2ea, [0.38, 0.02, 0.5]);
      for (const sx of [-1, 1]) P.b(Cl, sx * (w / 2 + 0.06), 0.5, 0, 0.02, 0.3, len + 0.1, 'fabric', 0xf6f2ea, [0.02, 0.3, 0.5]);
      P.b(Cl, 0, 0.8, 0, 0.4, 0.01, len, 'fabric', RED, [0.4, 0.01, 0.5]);
      const n = Math.round((len - 0.6) / 0.9);
      for (let k = 0; k <= n; k++) {
        const z = -len / 2 + 0.3 + k * (len - 0.6) / n;
        for (const sx of [-1, 1]) {
          const D = K.body('pl_plate', { snd: 'gold_clang' }); P.b(D, sx * 0.45, 0.8, z, 0.3, 0.02, 0.3, GM, GOLD, 1); P.b(D, sx * 0.45, 0.82, z, 0.2, 0.01, 0.2, 'ceramic', 0xfaf6ee, 1);
          const G = K.body('pl_goblet', { shatter: true, snd: 'glass_fine' }); P.b(G, sx * 0.3, 0.8, z - 0.22, 0.06, 0.12, 0.06, 'glass', 0xe8f4ff, 1); P.b(G, sx * 0.3, 0.92, z - 0.22, 0.1, 0.1, 0.1, 'bottle', 0x8a1020, 1);
        }
        if (k % 2 === 1) { const B = K.body('bottle', { snd: 'bottle_break' }); P.b(B, 0.1, 0.81, z, 0.09, 0.28, 0.09, 'bottle', 0x2a3a1a, 1); P.b(B, 0.1, 1.09, z, 0.04, 0.1, 0.04, 'bottle', 0x2a3a1a, 1); }
        if (k % 2 === 0 && k > 0 && k < n) {
          const C = K.body('pl_tcandle', { lamp: true, snd: 'gold_clang' });
          P.b(C, 0, 0.81, z, 0.16, 0.04, 0.16, GM, GOLD, 1); P.b(C, 0, 0.85, z, 0.05, 0.36, 0.05, GM, GOLD, [0.05, 0.18, 0.05]); P.b(C, 0, 1.21, z, 0.5, 0.04, 0.06, GM, GOLDL, [0.25, 0.04, 0.06]);
          for (const x of [-0.22, 0, 0.22]) { P.b(C, x, 1.25, z, 0.05, 0.16, 0.05, 'ceramic', 0xfff4e0, 1); P.b(C, x, 1.41, z, 0.035, 0.06, 0.035, 'lamp', 0xffb050, 1); }
        }
      }
    },
    // 背の高い いす(赤い布・金の わく)。前 = +z
    pl_chair(K, P, o) {
      const C = K.body('pl_chair', { snd: 'wood' });
      for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) P.b(C, x, 0, z, 0.06, 0.45, 0.06, GM, GOLD, [0.06, 0.225, 0.06]);
      P.b(C, 0, 0.45, 0, 0.5, 0.1, 0.5, 'fabric', RED, [0.25, 0.1, 0.25]);
      P.b(C, 0, 0.55, -0.22, 0.5, 0.9, 0.06, GM, GOLD, [0.25, 0.3, 0.06]);
      P.b(C, 0, 0.62, -0.185, 0.38, 0.72, 0.02, 'fabric', RED2, [0.19, 0.36, 0.02]);
      P.b(C, 0, 1.45, -0.22, 0.2, 0.1, 0.06, GM, GOLDL, 1);
    },
    // 金の パイプオルガン(奥の壁・木の 台・高さの ちがう 金の 管・鍵盤)。前 = +z
    pl_organ(K, P, o) {
      const w = o.w || 4.2, B = K.body('pl_organcase', { snd: 'wood' });
      P.b(B, 0, 0, 0, w, 1.3, 0.8, 'wood', DARKWOOD, [0.42, 0.33, 0.4]);
      P.b(B, 0, 1.3, -0.15, w, 0.12, 0.5, GM, GOLD, [0.42, 0.12, 0.25]);
      const K2 = K.body('pl_organkeys', { stick: true, snd: 'piano' });
      for (let r = 0; r < 2; r++) { P.b(K2, 0, 0.8 + r * 0.12, 0.46 - r * 0.08, 1.4, 0.04, 0.16, 'ceramic', 0xfaf6ee, [0.35, 0.04, 0.16]); for (let i = 0; i < 10; i++) P.b(K2, -0.6 + i * 0.13, 0.84 + r * 0.12, 0.46 - r * 0.08, 0.05, 0.03, 0.08, 'wood', 0x111111, 1); }
      const n = Math.round((w - 0.2) / 0.26);
      for (let i = 0; i < n; i++) {
        const t = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2), h = 1.4 + (1 - t * t) * 2.3 + (i % 2) * 0.25;
        const Pp = K.body('pl_pipe', { snd: 'gold_clang', landSnd: 'heavy_land' }), x = -w / 2 + 0.1 + (i + 0.5) * (w - 0.2) / n;
        P.b(Pp, x, 1.42, -0.15, 0.2, h, 0.2, GM, i % 2 ? GOLD : GOLDL, [0.2, 0.4, 0.2]);
        P.b(Pp, x, 1.42 + 0.3, -0.04, 0.12, 0.1, 0.012, 'metal', 0x2a1a10, 1);   // 口
      }
    },
  },
  areas: [
    // エリア1: 黄金の 大広間。▼は まん中の 大シャンデリアと 奥の 金のつぼ
    { time: 32,
      goal: { pct: 0.26, text: '大広間を こわせ', target: 'シャンデリアと金のつぼ' },
      room: { x0: -2.6, x1: 2.6, zf: -0.7, zb: -12.6, h: H, wall: 0xeee2c8, wallMat: 'marble', baseColor: 0x3a2a1c, skip: ['B'],
        windowsL: [[-11.6, -10.0], [-3.6, -2.0]], windowsR: [[-11.6, -10.0], [-3.6, -2.0]], winY: [1.2, 4.6], glass: 0xffd8a8,
        floor: { mat: 'marble', colors: [0xf2ede4, 0x1e1a1a], tile: 0.8 },
        pillarX: PX, pillarZ: [-4.6, -9.2], pillarMat: 'ceramic', pillarColor: CREAM, pillarSize: 0.6,
        beamColor: 0xe6d8b8, ceilColor: 0xf0e4c4, ceilMat: 'ceil', lamps: 'none' },
      items: [
        ['pl_runner', 0, 0, 0, { z1: -12.5, free: true }],
        ['pl_trim', 0, 0, 0, { pz: [-4.6, -9.2], free: true }],
        ['pl_goldcol', PX[0], -6.9, 0], ['pl_goldcol', PX[1], -6.9, 0], ['pl_goldcol', PX[0], -11.5, 0, { free: true }], ['pl_goldcol', PX[1], -11.5, 0, { free: true }],
        ['pl_coffer', 0, 0, 0, { js: [-2.5, -4.0, -5.5, -7.0, -8.5, -10.0, -11.5], free: true }],
        ['pl_chandelier', 0, -2.5, 0, { rings: [0.75, 0.45], chain: 1.0 }],
        ['pl_chandelier', 0, -10.0, 0, { rings: [1.45, 1.1, 0.75, 0.42], chain: 0.7, target: 0.3 }],   // 大きい▼の シャンデリアは 奥へ(始まりの数字・▼と 重ねない)
        ['pl_urn', -1.0, -11.6, 0, { s: 1.35, target: 0.3 }], ['pl_urn', 1.0, -11.6, 0, { s: 1.35, target: 0.3 }],
        ['pl_urn', -1.35, -7.6, 0, { s: 1.0 }], ['pl_urn', 1.35, -7.6, 0, { s: 1.0 }],
        ['pl_valance', 0, -12.6, 0, { w: 5.2, free: true }],
        ['pl_curtain', 0, -12.6, 0, { x0: -2.6, x1: -1.6, y0: 0, free: true }], ['pl_curtain', 0, -12.6, 0, { x0: 1.6, x1: 2.6, y0: 0, free: true }],
        ['pl_mirror', -2.6, -8.1, 1, { w: 1.5, h: 2.4, y0: 0.9, free: true }], ['pl_mirror', 2.6, -8.1, 3, { w: 1.5, h: 2.4, y0: 0.9, free: true }],
        ['pl_wallrail', -2.6, -5.8, 1, { len: 2.0, free: true }], ['pl_wallrail', 2.6, -5.8, 3, { len: 2.0, free: true }],
        ['pl_chest', -0.72, -3.05, 0], ['pl_bars', 0.74, -3.0, 0, { rows: 3, deep: 2, free: true }],   // 手前の 宝箱は 小ぶりにして 少し奥へ
      ] },
    // エリア2: 奥の壁が はじけて 宝物庫。▼は 金の延べ棒の 大きな山と 宝箱
    { time: 23, camera: { pos: [0, 1.8, -12.1], look: [0, 0.9, -20.5] }, moveTime: 1.8,
      spot: { pos: [0, 5.0, -14.0], target: [0, 0.3, -17.8], power: 150 },
      hint: '宝物庫だ! 金の山を くずせ',
      goal: { pct: 0.28, text: '宝物庫を こわせ', target: '金の山と宝箱' },
      wall: { x: 0, z: -12.75, w: 5.2, h: H + 0.25, color: 0xeee2c8, mat: 'marble' },
      room: { x0: -2.6, x1: 2.6, zf: -12.6, zb: -21.0, h: H, wall: 0x9a7a52, wallMat: 'stone', baseColor: 0x4a3420, skip: ['L', 'R'],
        floor: { mat: 'stone', colors: [0x8a7050, 0x7a6244], tile: 0.9 },
        pillarX: [2.1], pillarZ: [-13.2, -20.4], pillarMat: 'stone', pillarColor: 0x6a5440, pillarSize: 0.5,
        beamColor: 0x6a5238, ceilColor: 0x5a4630, lamps: 'none' },
      items: [
        ['pl_bars', 0, -17.6, 0, { rows: 6, deep: 4, target: 0.25 }],
        ['pl_chest', -1.5, -19.6, 0, { target: 0.3 }], ['pl_chest', 1.4, -19.9, 0, { target: 0.3 }],
        ['pl_bars', -1.6, -15.2, 0, { rows: 3, deep: 2 }], ['pl_bars', 1.5, -15.0, 0, { rows: 4, deep: 2 }],   // 手前の 金の山も 数える(すぐ終わらないように)
        ['pl_coinpile', 0.2, -15.6, 0, { r: 0.6 }], ['pl_coinpile', -0.6, -19.2, 0, { r: 0.45 }],
        ['pl_vshelf', 2.33, -17.4, 3, { w: 2.2 }],
        ['pl_jewelcase', 0, -20.4, 0],
        ['pl_torch', -0.9, -21.0, 0, { free: true }], ['pl_torch', 0.9, -21.0, 0, { free: true }], ['pl_torch', 2.6, -14.4, 3, { free: true }],
        ['pl_coffer', 0, 0, 0, { js: [-18.2], free: true }],
        ['pl_chandelier', 0, -18.2, 0, { rings: [0.8, 0.5], chain: 1.2 }],
      ] },
    // エリア3: 左を向くと 玉座の間。▼は 金の玉座と 段の上の つぼ
    { time: 22, camera: { pos: [-2.1, 1.85, -16.8], look: [-13, 2.2, -16.8] }, moveTime: 2.0,
      spot: { pos: [-5.0, 5.2, -16.8], target: [-9.5, 1.0, -16.8], power: 90 },
      hint: '玉座の間だ! さいごの 玉座を こわせ',
      goal: { pct: 0.28, text: '玉座の間を こわせ', target: '玉座とつぼ' },
      wall: { x: -2.75, z: -16.8, rot: 1, w: 8.4, h: H + 0.25, color: 0x5a4632, mat: 'stone' },
      room: { x0: -12.0, x1: -2.6, zf: -12.6, zb: -21.0, h: H, wall: 0xeee2c8, wallMat: 'marble', baseColor: 0x3a2a1c, skip: ['R'], front: true,
        floor: { mat: 'marble', colors: [0xf2ede4, 0x1e1a1a], tile: 0.8 },
        pillarX: [-5.0, -9.4], pillarZ: [-13.3, -20.3], pillarMat: 'ceramic', pillarColor: CREAM, pillarSize: 0.6,
        beamColor: 0xe6d8b8, ceilColor: 0xf0e4c4, ceilMat: 'ceil', lamps: 'none' },
      items: [
        ['pl_trim', 0, 0, 0, { px: [-5.0, -9.4], pz: [-13.3, -20.3], free: true }],
        ['pl_stairs', 1.4, -16.8, 1, { free: true }],
        ['pl_throne', 1.4 - 11.55, -16.8, 1, { y: DAIS_Y, target: 0.25 }],
        ['pl_urn', 1.4 - 11.0, -15.4, 1, { y: DAIS_Y, s: 1.3, target: 0.3 }], ['pl_urn', 1.4 - 11.0, -18.2, 1, { y: DAIS_Y, s: 1.3, target: 0.3 }],
        ['pl_urn', -4.6, -14.2, 0, { s: 1.0 }], ['pl_urn', -4.6, -19.4, 0, { s: 1.0 }],
        ['pl_curtain', -12.0, -16.8, 1, { x0: -4.2, x1: -2.6, y0: 0 }], ['pl_curtain', -12.0, -16.8, 1, { x0: 2.6, x1: 4.2, y0: 0 }],
        ['pl_valance', -12.0, -16.8, 1, { w: 8.4 }],
        ['pl_stained', -12.0, -16.8, 1, { w: 2.6, y0: 3.3, ny: 7 }],
        ['pl_mirror', -7.2, -12.6, 2, { w: 1.6, h: 2.6, y0: 0.9 }], ['pl_mirror', -7.2, -21.0, 0, { w: 1.6, h: 2.6, y0: 0.9 }],
        ['pl_coffer', 0, 0, 0, { js: [-16.8], x0: -12.0, x1: -2.6, free: true }],
        ['pl_chandelier', -7.0, -16.8, 0, { rings: [1.3, 0.95, 0.6], chain: 0.8 }],
        ['pl_coinpile', -6.6, -15.6, 0, { r: 0.45, free: true }],
      ] },
    // エリア4: 宝物庫の 右の壁が はじけて 鏡の間。▼は 大シャンデリアと まん中の 大きな鏡
    { time: 23, camera: { pos: [2.1, 1.85, -16.8], look: [12.0, 2.1, -16.8] }, moveTime: 2.0,
      spot: { pos: [8.9, 4.7, -16.8], target: [11.0, 0.4, -16.8], power: 125 },   // シャンデリアより 奥から 照らす(鏡に シャンデリアの 影の しみを 落とさない)
      hint: '鏡の間だ! 鏡と シャンデリアを われ',
      goal: { pct: 0.26, text: '鏡の間を こわせ', target: 'シャンデリアと 大きな鏡' },
      wall: { x: 2.75, z: -16.8, rot: 1, w: 8.4, h: H + 0.25, color: 0x9a7a52, mat: 'stone' },
      room: { x0: 2.6, x1: 12.0, zf: -12.6, zb: -21.0, h: H, wall: 0xf2e8d4, wallMat: 'marble', baseColor: 0x3a2a1c, skip: ['L', 'B'], front: true,
        floor: { mat: 'wood', colors: [0x9a6434, 0x7a4a24], tile: 1.2 },
        pillarX: [9.6], pillarZ: [-14.0, -19.6], pillarMat: 'ceramic', pillarColor: CREAM, pillarSize: 0.6,
        beamColor: 0xe6d8b8, ceilColor: 0xf0e4c4, ceilMat: 'ceil', lamps: 'none' },
      items: [
        ['pl_trim', 0, 0, 0, { px: [9.6], pz: [-14.0, -19.6], free: true }],
        ['pl_mirror', 12.0, -16.8, 3, { w: 1.6, h: 3.2, y0: 0.6, target: 0.3 }],
        ['pl_mirror', 12.0, -14.8, 3, { w: 1.5, h: 2.9, y0: 0.9 }], ['pl_mirror', 12.0, -18.8, 3, { w: 1.5, h: 2.9, y0: 0.9 }],
        ['pl_console', 11.7, -14.8, 3, { w: 1.4, free: true }], ['pl_console', 11.7, -18.8, 3, { w: 1.4, free: true }],
        ['pl_chandelier', 8.3, -17.4, 0, { rings: [1.3, 0.95, 0.6], chain: 0.9, target: 0.35 }],
        ['pl_candela', 10.2, -15.6, 0, { free: true }], ['pl_candela', 10.2, -18.0, 0, { free: true }],
        ['pl_runner', 11.7, -16.8, 1, { z1: -8.5, free: true }],
        ['pl_bench', 5.8, -16.0, 0, { w: 1.0 }], ['pl_bench', 5.8, -17.6, 0, { w: 1.0 }],
        ['pl_pouf', 7.6, -16.8, 0],
        ['pl_urn', 10.95, -15.85, 0, { s: 0.45 }], ['pl_urn', 10.95, -17.75, 0, { s: 0.45 }],
        ['pl_rope', 10.7, -16.8, 1, { n: 2, sp: 1.1 }],
        ['pl_coffer', 0, 0, 0, { js: [-14.4, -17.4, -20.4], x0: 2.6, x1: 12.0, free: true }],
      ] },
    // エリア5: 鏡の間の 奥の壁が はじけて 晩さん会の 大食堂(さいご)。▼は 長い食卓と 大シャンデリア
    { time: 28, camera: { pos: [7.3, 1.85, -20.6], look: [7.3, 1.7, -30.6] }, moveTime: 2.0,
      spot: { pos: [7.3, 5.2, -22.5], target: [7.3, 0.8, -26.5], power: 100 },
      hint: 'さいごの 大食堂だ! ぜんぶ こわせ',
      goal: { pct: 0.26, text: '大食堂を こわせ', target: '食卓と 大シャンデリア' },
      wall: { x: 7.3, z: -21.15, w: 9.4, h: H + 0.25, color: 0xf2e8d4, mat: 'marble' },
      room: { x0: 2.6, x1: 12.0, zf: -21.0, zb: -30.6, h: H, wall: 0x8a1a24, baseColor: 0x3a2a1c, skip: [],
        floor: { mat: 'marble', colors: [0xf2ede4, 0x1e1a1a], tile: 1.2 },
        pillarX: [4.4, 10.2], pillarZ: [-29.8], pillarMat: 'ceramic', pillarColor: CREAM, pillarSize: 0.6,
        beamColor: 0xe6d8b8, ceilColor: 0xf0e4c4, ceilMat: 'ceil', lamps: 'none' },
      items: [
        ['pl_trim', 0, 0, 0, { px: [4.4, 10.2], pz: [-29.8], free: true }],
        ['pl_btable', 7.3, -25.9, 0, { len: 5.0, w: 1.4, target: 0.3 }],
        ['pl_chair', 6.2, -24.4, 1], ['pl_chair', 6.2, -25.9, 1], ['pl_chair', 6.2, -27.4, 1, { free: true }],
        ['pl_chair', 8.4, -24.4, 3], ['pl_chair', 8.4, -25.9, 3], ['pl_chair', 8.4, -27.4, 3, { free: true }],
        ['pl_chair', 7.3, -28.85, 0, { free: true }],
        ['pl_chandelier', 7.3, -24.3, 0, { rings: [1.45, 1.1, 0.75, 0.42], chain: 0.7, target: 0.35 }],
        ['pl_chandelier', 7.3, -27.3, 0, { rings: [0.9, 0.6, 0.35], chain: 1.0 }],
        ['pl_organ', 7.3, -30.18, 0, { w: 4.2 }],
        ['pl_candela', 4.0, -23.2, 0], ['pl_candela', 10.6, -23.2, 0],
        ['pl_wine', 5.7, -28.9, 0, { free: true }], ['pl_wine', 8.9, -28.9, 0, { free: true }],   // いすの かげで 弾が とどきにくいので 数えない
        ['pl_cart', 9.7, -27.6, 3, { free: true }],
        ['pl_urn', 4.9, -29.5, 0, { s: 0.55, free: true }], ['pl_urn', 9.7, -29.5, 0, { s: 0.55, free: true }],
        ['pl_coffer', 0, 0, 0, { js: [-24.3, -27.3], x0: 2.6, x1: 12.0, free: true }],
      ] },
  ],
};
