// ステージ1「月曜のオフィス」(設計書 2-1)。モニターとデスクの部屋。蛍光灯が落ちる。
const objects = [];
const add = (o) => { objects.push(o); return o; };

// 近: 左右にデスク(モニター2・キーボード・PC・椅子)
for (const [sx, tag] of [[-1, 'L'], [1, 'R']]) {
  const x = sx * 1.0, z = -4.6, id = 'deskN' + tag;
  add({ id, kind: 'desk', pos: [x, 0, z], size: [1.3, 0.75, 0.7], color: '#c9a67a', hp: 4, pts: 60 });
  add({ kind: 'monitor', pos: [x - 0.3, 0.75, z - 0.15], size: [0.5, 0.38, 0.05], screen: 'spreadsheet', on: id });
  add({ kind: 'monitor', pos: [x + 0.28, 0.75, z - 0.15], size: [0.5, 0.38, 0.05], screen: 'graph', on: id });
  add({ kind: 'keyboard', pos: [x, 0.75, z + 0.15], on: id });
  add({ kind: 'pc', pos: [x + sx * 0.55, 0.75, z - 0.05], size: [0.16, 0.36, 0.36], on: id });
  add({ kind: 'chair', pos: [x, 0, z + 0.9], color: sx < 0 ? '#334' : '#3a2f44', hp: 2 });
}
// 中: 4台のデスクの島(モニター・PC・書類)
let n = 0;
for (const [x, z] of [[-0.85, -6.8], [0.85, -6.8], [-0.85, -8.0], [0.85, -8.0]]) {
  const id = 'deskM' + (++n);
  add({ id, kind: 'desk', pos: [x, 0, z], size: [1.3, 0.75, 0.7], color: '#c9a67a', hp: 4, pts: 60 });
  add({ kind: 'monitor', pos: [x - 0.15, 0.75, z - 0.1], size: [0.5, 0.38, 0.05], screen: n % 2 ? 'graph' : 'spreadsheet', on: id });
  add({ kind: 'pc', pos: [x + 0.45, 0.75, z], size: [0.16, 0.36, 0.36], on: id });
  add({ kind: 'papers', pos: [x - 0.45, 0.75, z + 0.15], on: id });
  if (n <= 2) add({ kind: 'keyboard', pos: [x, 0.75, z + 0.18], on: id });
  if (n > 2) add({ kind: 'books', pos: [x + 0.1, 0.75, z + 0.18], size: [0.26, 0.2, 0.16], on: id });
}
add({ kind: 'chair', pos: [-0.85, 0, -5.9], color: '#334', hp: 2 });
add({ kind: 'chair', pos: [0.85, 0, -5.9], color: '#334', hp: 2 });
add({ kind: 'chair', pos: [-0.85, 0, -8.9], color: '#334', hp: 2, rot: [0, Math.PI, 0] });
add({ kind: 'chair', pos: [0.85, 0, -8.9], color: '#334', hp: 2, rot: [0, Math.PI, 0] });
// 左右の腰高パーティション(木枠+布)
add({ kind: 'partition', pos: [-2.4, 0, -6.6], size: [1.6, 1.3, 0.08], color: '#9fb3c8', rot: [0, Math.PI / 2, 0] });
add({ kind: 'partition', pos: [-2.4, 0, -8.4], size: [1.6, 1.3, 0.08], color: '#9fb3c8', rot: [0, Math.PI / 2, 0] });
add({ kind: 'partition', pos: [2.4, 0, -6.6], size: [1.6, 1.3, 0.08], color: '#9fb3c8', rot: [0, Math.PI / 2, 0] });
add({ kind: 'partition', pos: [2.4, 0, -8.4], size: [1.6, 1.3, 0.08], color: '#9fb3c8', rot: [0, Math.PI / 2, 0] });
// 奥: 左にコピー機とウォーターサーバー、右にホワイトボードと本棚
add({ kind: 'copier', pos: [-3.0, 0, -10.6], size: [0.9, 1.1, 0.7] });
add({ kind: 'bottle', pos: [-2.1, 0, -10.6], size: [0.34, 1.45, 0.34], color: '#78c8ff', stand: 0.95, pts: 30 });
add({ kind: 'partition', pos: [2.4, 0, -10.9], size: [1.6, 1.3, 0.08], color: '#ffffff', mat: 'metal', hp: 2, pts: 30 });   // ホワイトボード
add({ id: 'shelf1', kind: 'shelfUnit', pos: [3.6, 0, -10.6], size: [0.9, 1.6, 0.3], color: '#8a6a48', hp: 3, pts: 60 });
add({ id: 'shelfB1', kind: 'shelf', pos: [3.6, 0.5, -10.6], size: [0.84, 0.04, 0.3], on: 'shelf1' });
add({ id: 'shelfB2', kind: 'shelf', pos: [3.6, 1.05, -10.6], size: [0.84, 0.04, 0.3], on: 'shelf1' });
for (let i = 0; i < 2; i++) { add({ kind: 'books', pos: [3.4 + i * 0.4, 0.54, -10.6], size: [0.3, 0.26, 0.2], color: i ? '#3a6ab0' : '#b04a4a', on: 'shelfB1' }); }
for (let i = 0; i < 2; i++) { add({ kind: 'books', pos: [3.4 + i * 0.4, 1.09, -10.6], size: [0.3, 0.26, 0.2], color: i ? '#d4a640' : '#4a8a5a', on: 'shelfB2' }); }
for (let i = 0; i < 2; i++) { add({ kind: 'books', pos: [3.4 + i * 0.4, 1.64, -10.6], size: [0.3, 0.26, 0.2], color: i ? '#b04a4a' : '#3a6ab0', on: 'shelf1' }); }
add({ kind: 'papers', pos: [2.9, 0, -10.0], size: [0.3, 0.1, 0.22] });
add({ kind: 'papers', pos: [-1.5, 0, -9.0], size: [0.3, 0.08, 0.22] });
// 奥: 一面のガラス壁(縦2×横4 = 8枚)。向こうに夜景
for (let iy = 0; iy < 2; iy++) for (let ix = 0; ix < 4; ix++) {
  add({ kind: 'glassPane', pos: [-2.4 + ix * 1.6, iy * 1.5, -12], size: [1.56, 1.48, 0.04], mat: 'glass', pts: 30, group: 'glassWall' });
}
// 上: 蛍光灯 6本(2列×3)。落下物
for (const [x, z] of [[-1.0, -4.6], [1.0, -4.6], [-0.85, -7.4], [0.85, -7.4], [-1.2, -10.4], [1.2, -10.4]]) {
  add({ kind: 'fluorescent', pos: [x, 3.0, z], size: [1.2, 0.08, 0.3], mat: 'lamp', hp: 1, drop: { damage: 2, radius: 0.9 }, group: 'lampRow' });
}

export default {
  id: 'office', no: 1,
  title: '月曜のオフィス', sub: 'モニターとデスクの部屋',
  color: '#2c4a7a',
  time: 60,
  // おかわり: 10秒から52秒まで 3秒ごとに 3個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 52, every: 3, n: 3 },
  waveKinds: ['monitor', 'keyboard', 'bottle'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 1.8, 0.4], look: [0, 0.75, -7], fov: 66 },
  light: { sky: '#dfe8ff', ground: '#6a6a74', skyPower: 1.0, sun: [0.3, 1, 0.5], sunColor: '#ffffff', sunPower: 0.8, bg: '#0b0a12',
    points: [{ pos: [0, 2.9, -7], color: '#ffffff', power: 1.2, distance: 9, follows: 'lampRow' }, { pos: [0, 1.2, -6.5], color: '#6fb8ff', power: 0.6, distance: 6 }] },
  room: { floor: 'carpet-gray', wall: '#e8e8ee', ceiling: '#f4f4f8', back: 'city-night', size: [12, 3.1, 16], frame: { z: -12, open: [-3.2, 3.2, 0, 3.0] } },
  bgm: { tempo: 104, key: 'C', mood: 'light' },
  darken: { by: 'lampRow', min: 0.3 },
  objects,
  links: [
    { when: 'destroyed', of: 'glassWall', count: 'all', do: 'papers', what: { pos: [0, 1.5, -11], count: 24 } },
  ],
  hint: 'タップで撃つ なぞっても撃てる',
};
