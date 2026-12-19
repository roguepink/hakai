// ステージ2「白い食器の店」(設計書 2-2)。棚いっぱいの皿とグラスのタワー。
const objects = [];
const add = (o) => { objects.push(o); return o; };
const PASTEL = ['#ffffff', '#bfe3f7', '#ffd4e0', '#d2f0c8', '#fff3c4'];
const R90 = [0, Math.PI / 2, 0], R90N = [0, -Math.PI / 2, 0];

// 左右の 3段の木の棚(2台ずつ)。棚板(shelf)は 支柱(shelfUnit)に乗り、皿・カップ・ティーポットは 棚板に乗る
let u = 0, c = 0;
for (const sx of [-1, 1]) for (const z0 of [-7.4, -10.4]) {
  const x = sx * 2.45, uid = 'unit' + (++u), RU = sx < 0 ? R90 : R90N;
  add({ id: uid, kind: 'shelfUnit', pos: [x, 0, z0], size: [2.6, 1.9, 0.42], color: '#8a6a48', hp: 5, pts: 60, rot: RU });
  for (let t = 0; t < 3; t++) {
    const y = 0.45 + t * 0.55, bid = uid + 'b' + t;
    add({ id: bid, kind: 'shelf', pos: [x, y, z0], size: [2.5, 0.04, 0.4], color: '#a67c52', hp: 3, pts: 20, rot: RU, on: uid });
    // 皿 3(立てて飾る・店の中央を向く)・カップ 2・ティーポット(段ごとに1つ、交互)
    for (let i = 0; i < 3; i++) add({ kind: 'plate', pos: [x - sx * 0.05, y + 0.04, z0 - 0.9 + i * 0.9], size: [0.26, 0.26, 0.02], color: PASTEL[(c++) % 5], rim: PASTEL[(c + 2) % 5], rot: R90, on: bid });
    for (let i = 0; i < 2; i++) add({ kind: 'cup', pos: [x + sx * 0.06, y + 0.04, z0 - 0.45 + i * 0.9], size: [0.11, 0.1, 0.11], color: PASTEL[(c++) % 5], on: bid });
    if ((t + u) % 2 === 0) add({ kind: 'teapot', pos: [x + sx * 0.02, y + 0.04, z0 + 1.05], size: [0.26, 0.2, 0.2], color: PASTEL[(c++) % 5], on: bid });
  }
}
// 中央手前: グラスのタワー(ワイングラス 15 を 5-4-3-2-1 に)。いちばん下を撃つと全部崩れる
const GH = 0.3;
for (let row = 0; row < 5; row++) {
  const cnt = 5 - row, y = row * GH;
  for (let i = 0; i < cnt; i++) add({ kind: 'glassCup', pos: [(i - (cnt - 1) / 2) * 0.21, y, -4.6], size: [0.1, GH, 0.1], stack: 'tower', pts: 10 });
}
// 中央奥: ガラスの陳列ケース 2台(土台は飾り・中に花瓶 3 ずつ)
for (const x of [-1.2, 1.2]) {
  const z = -9.6;
  add({ kind: 'decor', shape: 'box', pos: [x, 0, z], size: [1.0, 0.3, 0.6], color: '#2a2a33' });
  for (const [dx, dz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) add({ kind: 'decor', shape: 'box', pos: [x + dx, 0.3, z + dz], size: [0.03, 1.2, 0.03], color: '#2a2a33' });
  add({ kind: 'glassPane', pos: [x, 0.3, z + 0.3], size: [1.0, 1.2, 0.03], pts: 20, group: 'cases' });            // 前
  add({ kind: 'glassPane', pos: [x, 0.3, z - 0.3], size: [1.0, 1.2, 0.03], pts: 20, group: 'cases' });            // 後ろ
  add({ kind: 'glassPane', pos: [x - 0.5, 0.3, z], size: [1.0, 1.2, 0.03], pts: 20, group: 'cases', rot: R90 }); // 左
  add({ kind: 'glassPane', pos: [x + 0.5, 0.3, z], size: [1.0, 1.2, 0.03], pts: 20, group: 'cases', rot: R90 }); // 右
  for (let i = 0; i < 3; i++) add({ kind: 'vase', pos: [x - 0.3 + i * 0.3, 0.3, z], size: [0.18, 0.42 + (i % 2) * 0.1, 0.18], color: ['#7fb3d5', '#f0a3b8', '#9ed39a'][i] });
}
// 奥の壁: 鏡の板 3枚
for (const x of [-1.9, 0, 1.9]) add({ kind: 'glassPane', pos: [x, 0.3, -12.6], size: [1.6, 2.4, 0.05], mirror: true, pts: 30, group: 'mirrors' });
// 上: 吊りランプ 2(陳列ケースの真上。落ちるとケースを突きやぶる)
for (const x of [-1.2, 1.2]) add({ kind: 'pendant', pos: [x, 2.3, -9.6], size: [0.55, 0.38, 0.55], color: '#e8c070', chain: 0.32, mat: 'lamp', hp: 1, drop: { damage: 6, radius: 0.9 }, group: 'lamps' });

export default {
  id: 'dishes', no: 2,
  title: '白い食器の店', sub: '棚いっぱいの皿とグラスのタワー',
  color: '#7a5a3a',
  time: 60,
  camera: { pos: [0, 1.8, 0.4], look: [0, 0.75, -7], fov: 66 },
  light: { sky: '#fff1dc', ground: '#9a8a78', skyPower: 1.05, sun: [-0.2, 1, 0.6], sunColor: '#fff4e0', sunPower: 0.7, bg: '#1a1410',
    points: [{ pos: [0, 2.2, -8], color: '#ffd9a0', power: 1.0, distance: 8, follows: 'lamps' }, { pos: [0, 1.0, -4.5], color: '#ffffff', power: 0.5, distance: 5 }] },
  room: { floor: 'wood', wall: '#f3ede4', ceiling: '#fbf8f2', back: '#e9e1d4', size: [10, 3.0, 14] },
  bgm: { tempo: 112, key: 'F', mood: 'light' },
  darken: { by: 'lamps', min: 0.55 },
  objects,
  links: [],
};
