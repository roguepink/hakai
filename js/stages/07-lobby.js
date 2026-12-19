// ステージ7「シャンデリアの夜」(設計書 2-7)。ホテルのロビー。大シャンデリアを3発撃つと鎖が切れて、下のテーブルと花瓶ごと床で砕け散る。
const objects = [];
const add = (o) => { objects.push(o); return o; };
const MARBLE = '#ece4d4', GOLD = '#d9b24a', WINE = '#7a2030';

// 上中央: 大シャンデリア(主役)。真下: 丸い大理石のテーブル+巨大な花瓶
add({ id: 'bigChand', kind: 'chandelier', pos: [0, 3.0, -7.0], size: [2.6, 1.6, 2.6], chain: 1.9, group: 'bigChand', pts: 300 });
add({ id: 'rtable', kind: 'table', pos: [0, 0, -7.0], size: [1.5, 0.8, 1.5], color: MARBLE, mat: 'stone', hp: 3, pts: 120 });
add({ kind: 'vase', pos: [0, 0.8, -7.0], size: [0.6, 1.15, 0.6], color: '#2a5a8a', on: 'rtable', pts: 60, debris: { count: [28, 32], shape: 'chunk' } });
for (const [dx, dz] of [[-0.5, 0.35], [0.5, 0.35]]) add({ kind: 'glassCup', pos: [dx, 0.8, -7.0 + dz], size: [0.1, 0.3, 0.1], on: 'rtable' });
// 四隅: 小シャンデリア 4(1発で落ちる)
for (const [x, z] of [[-1.35, -4.8], [1.35, -4.8], [-2.3, -10.2], [2.3, -10.2]]) add({ kind: 'chandelier', pos: [x, 3.75, z], size: [0.9, 0.65, 0.9], chain: 2.1, hp: 1, pts: 50, drop: { damage: 2, radius: 0.9 }, debris: { count: [20, 24], shape: 'shard' }, group: 'chands' });
// 左右: 石の柱 4(6発で崩れて、近くを巻きこむ)
for (const [x, z] of [[-2.0, -5.6], [2.0, -5.6], [-2.7, -9.4], [2.7, -9.4]]) add({ kind: 'pillar', pos: [x, 0, z], size: [0.7, 6.4, 0.7], color: MARBLE });
// 左: 受付カウンター(大理石+木)と、その上のベル・ガラスのランプ 2・花瓶・台帳
add({ id: 'counter', kind: 'counter', pos: [-2.05, 0, -7.9], size: [2.0, 1.05, 0.6], color: '#e2d6c2', rot: [0, Math.PI / 2, 0], hp: 4, pts: 120 });
add({ kind: 'bell', pos: [-1.95, 1.05, -7.4], on: 'counter' });
add({ kind: 'tableLamp', pos: [-2.05, 1.05, -7.05], on: 'counter' });
add({ kind: 'tableLamp', pos: [-2.05, 1.05, -8.75], on: 'counter' });
add({ kind: 'vase', pos: [-2.1, 1.05, -8.2], size: [0.2, 0.42, 0.2], color: '#c0392b', on: 'counter' });
add({ kind: 'books', pos: [-2.0, 1.05, -7.75], size: [0.3, 0.22, 0.2], color: WINE, on: 'counter', rot: [0, Math.PI / 2, 0] });
// 右: ソファ 2+クッション 4、ガラス天板のローテーブル(カップ・ポット)
add({ id: 'sofa1', kind: 'sofa', pos: [2.25, 0, -7.3], size: [1.8, 0.85, 0.85], color: WINE, rot: [0, -Math.PI / 2, 0] });
add({ id: 'sofa2', kind: 'sofa', pos: [1.05, 0, -9.6], size: [1.8, 0.85, 0.85], color: WINE });
for (const [x, z, s] of [[2.2, -6.8, 'sofa1'], [2.2, -7.8, 'sofa1'], [0.65, -9.55, 'sofa2'], [1.45, -9.55, 'sofa2']]) add({ kind: 'box', pos: [x, 0.48, z], size: [0.4, 0.34, 0.16], color: '#e8c87a', mat: 'soft', hp: 1, pts: 10, on: s, rot: [0, s === 'sofa1' ? Math.PI / 2 : 0, 0.1] });
add({ id: 'ltable', kind: 'glassTable', pos: [1.25, 0, -7.6], size: [0.8, 0.42, 1.2] });
for (const [dx, dz] of [[-0.15, -0.3], [0.15, 0.0], [-0.1, 0.32]]) add({ kind: 'cup', pos: [1.25 + dx, 0.42, -7.6 + dz], size: [0.09, 0.08, 0.09], color: '#ffffff', on: 'ltable' });
add({ kind: 'teapot', pos: [1.3, 0.42, -7.3], color: '#ffffff', on: 'ltable' });
// 近左: シャンパンタワー(グラス 10・下を撃つと上が崩れる)/ 近右: 荷物のカート(スーツケース 3)
add({ id: 'ctable', kind: 'table', pos: [-1.05, 0, -4.6], size: [0.8, 0.75, 0.8], color: '#f4ecdc', pts: 40 });
[[4, 0], [3, 1], [2, 2], [1, 3]].forEach(([n, row]) => { for (let i = 0; i < n; i++) add({ kind: 'glassCup', pos: [-1.05 + (i - (n - 1) / 2) * 0.13, 0.75 + row * 0.2, -4.6], size: [0.11, 0.2, 0.11], on: row === 0 ? 'ctable' : null, stack: 'champ', pts: 10 }); });
add({ id: 'cart', kind: 'box', pos: [1.1, 0.25, -4.5], size: [0.9, 0.06, 0.5], color: GOLD, mat: 'metal', hp: 2, pts: 30 });
add({ kind: 'rail', pos: [0.68, 0, -4.5], size: [0.04, 1.3, 0.04], color: GOLD, pts: 20 });
add({ kind: 'rail', pos: [1.52, 0, -4.5], size: [0.04, 1.3, 0.04], color: GOLD, pts: 20 });
add({ kind: 'rail', pos: [1.1, 1.3, -4.5], size: [0.86, 0.04, 0.04], color: GOLD, flat: true, noFoot: true, pts: 20 });
add({ kind: 'box', pos: [0.92, 0.31, -4.5], size: [0.38, 0.5, 0.26], color: '#2c3e50', mat: 'soft', hp: 2, pts: 20, on: 'cart' });
add({ kind: 'box', pos: [1.3, 0.31, -4.5], size: [0.34, 0.42, 0.24], color: '#c0392b', mat: 'soft', hp: 2, pts: 20, on: 'cart' });
add({ kind: 'box', pos: [1.1, 0.81, -4.5], size: [0.5, 0.2, 0.3], color: '#8e6b3a', mat: 'soft', hp: 1, pts: 20, on: 'cart', stack: 'bags' });
// 奥: 大階段(石の段 8+真ちゅうの手すり 4)、両脇の大きな壺、前のロープの柱
add({ kind: 'stairs', pos: [0, 0, -11.0], size: [3.4, 1.76, 2.8], color: '#e4dccb', group: 'stairs' });
add({ kind: 'vase', pos: [-2.05, 0, -10.9], size: [0.5, 1.0, 0.5], color: '#e8d9b0', pts: 40 });
add({ kind: 'vase', pos: [2.05, 0, -10.9], size: [0.5, 1.0, 0.5], color: '#e8d9b0', pts: 40 });
for (const x of [-1.2, 1.2]) add({ kind: 'rail', pos: [x, 0, -10.2], size: [0.06, 0.95, 0.06], color: GOLD, pts: 20 });
add({ kind: 'rail', pos: [0, 0.82, -10.2], size: [2.3, 0.06, 0.06], color: WINE, flat: true, noFoot: true, mat: 'soft', hp: 1, pts: 10 });
// 階段の上の壁一面の鏡 6(割れると鏡の中の光が消える)
for (let i = 0; i < 6; i++) add({ kind: 'mirror', pos: [-3.75 + i * 1.5, 2.0, -14.25], size: [1.3, 2.8, 0.05], group: 'mirrors' });
// 飾り(壊せない・背景に結合): 鏡の金の枠・奥の壁・階段の上の踊り場・柱の間の金の帯
add({ kind: 'decor', pos: [0, 0, -14.42], size: [12, 6.6, 0.2], color: '#d8c8a8' });
add({ kind: 'decor', pos: [0, 0, -14.1], size: [4.6, 1.76, 0.8], color: '#d4ccbb' });
for (let i = 0; i < 6; i++) { const x = -3.75 + i * 1.5; add({ kind: 'box', pos: [x, 1.9, -14.33], size: [1.44, 3.0, 0.06], color: GOLD, mat: 'metal', hp: 2, pts: 20, countAs: 0 }); }   // 鏡の金の枠(壊せる・割合には入れない)
add({ kind: 'decor', pos: [0, 5.0, -14.28], size: [9.6, 0.18, 0.12], color: GOLD });
add({ kind: 'decor', shape: 'cyl', pos: [0, 0.002, -7.0], size: [4.2, 0.01, 4.2], color: '#5a1a22' });   // 床の丸い絨毯

export default {
  id: 'lobby', no: 7,
  title: 'シャンデリアの夜', sub: 'ホテルのロビー。大シャンデリアが落ちる',
  color: '#7a5a1a',
  time: 60,
  // おかわり: 10秒から46秒まで 3秒ごとに 3個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 46, every: 3, n: 3 },
  waveKinds: ['vase', 'box', 'teapot', 'glassCup'],   // おかわりの種類(この面は 床に置ける物が少ないので 決めて書く)
  camera: { pos: [0, 1.7, 0.4], look: [0, 1.85, -7], fov: 68 },
  light: { sky: '#fff0d8', ground: '#5a3a2a', skyPower: 1.05, sun: [0.2, 1, 0.6], sunColor: '#ffe2b0', sunPower: 0.7, bg: '#140c0a',
    points: [{ pos: [0, 3.4, -7.0], color: '#ffd890', power: 2.0, distance: 9, follows: 'bigChand' }, { pos: [0, 3.6, -10.5], color: '#ffc070', power: 1.0, distance: 9, follows: 'chands' }] },
  room: { floor: 'dark-marble', wall: '#d8c8a8', ceiling: '#4a3424', back: '#3a2420', size: [12, 6.6, 17] },
  bgm: { tempo: 92, key: 'F', mood: 'elegant' },
  darken: { by: 'bigChand', min: 0.5 },     // 大シャンデリアを落とすと、小シャンデリアだけの薄暗いロビーに
  objects,
  links: [
    { when: 'destroyed', of: 'mirrors', count: 'all', do: 'ambient', what: { sky: '#b48ac8' } },   // 鏡のない部屋: 色が変わる
  ],
};
