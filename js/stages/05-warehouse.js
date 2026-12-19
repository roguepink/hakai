// ステージ5「箱の山」(設計書 2-5)。倉庫。木箱の山とドラム缶(赤は爆発)。吊り荷。シャッターが崩れると夕焼け。
const objects = [];
const add = (o) => { objects.push(o); return o; };

// 木箱のピラミッド(5-4-3-2-1 = 15個)を 2山。下の箱が壊れると上の箱が落ちる(stack)
function pyramid(name, cx, cz, s) {
  for (let row = 0; row < 5; row++) {
    const cnt = 5 - row, y = row * s;
    for (let i = 0; i < cnt; i++) add({ kind: 'crate', pos: [cx + (i - (cnt - 1) / 2) * s * 1.02, y, cz], size: [s, s, s], stack: name, pts: 20 });
  }
}
pyramid('pileA', -1.45, -6.3, 0.55);
pyramid('pileB', -1.9, -9.6, 0.6);
// 手前のばらの箱・ダンボール
add({ kind: 'crate', pos: [-0.35, 0, -4.1], size: [0.5, 0.5, 0.5] });
add({ kind: 'crate', pos: [0.45, 0, -3.95], size: [0.45, 0.45, 0.45] });
add({ kind: 'cardboard', pos: [1.4, 0, -4.3], size: [0.5, 0.4, 0.5] });
add({ kind: 'cardboard', pos: [1.95, 0, -4.2], size: [0.45, 0.45, 0.45] });
// 右: ドラム缶の群れ 14(灰 10・赤 4 = 爆発。近くの赤も誘爆)
const RED = new Set(['1,1', '2,3', '0,2', '3,1']);
let bi = 0;
for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
  const key = c + ',' + r, red = RED.has(key), x = 1.1 + c * 0.7 + (r % 2) * 0.2, z = -5.2 - r * 0.8;
  if (red) add({ kind: 'barrel', pos: [x, 0, z], size: [0.6, 0.9, 0.6], color: '#c0392b', mat: 'boom', explode: { radius: 1.3, damage: 2, delay: 0.15 }, pts: 100 });
  else add({ kind: 'barrel', pos: [x, 0, z], size: [0.6, 0.9, 0.6], color: ['#8a8f98', '#6f7580', '#9aa0aa'][bi++ % 3] });
}
add({ kind: 'barrel', pos: [0.5, 0, -8.6], size: [0.6, 0.9, 0.6], color: '#6f7580' });
add({ kind: 'barrel', pos: [1.2, 0, -8.9], size: [0.6, 0.9, 0.6], color: '#c0392b', mat: 'boom', explode: { radius: 1.3, damage: 2, delay: 0.15 }, pts: 100 });
// 右奥: 鉄の棚 2(3段・ダンボール 18)
let u = 0;
for (const z0 of [-10.2, -12.0]) {
  const uid = 'rack' + (++u), x = 2.7;
  add({ id: uid, kind: 'shelfUnit', pos: [x, 0, z0], size: [1.6, 2.3, 0.6], color: '#4a5560', mat: 'metal', hp: 4, pts: 100, rot: [0, -Math.PI / 2, 0] });
  for (let t = 0; t < 3; t++) {
    const bid = uid + 'b' + t, y = 0.1 + t * 0.72;
    add({ id: bid, kind: 'shelf', pos: [x, y, z0], size: [1.5, 0.05, 0.58], color: '#5a6570', mat: 'metal', hp: 2, pts: 20, rot: [0, -Math.PI / 2, 0], on: uid });
    for (let i = 0; i < 3; i++) add({ kind: 'cardboard', pos: [x, y + 0.05, z0 - 0.5 + i * 0.5], size: [0.44, 0.42, 0.46], color: ['#d8b98a', '#c9a878', '#e0c49a'][(i + t) % 3], on: bid });
  }
}
// 中央奥: 高い鉄の棚(3段・箱 20)
add({ id: 'tall', kind: 'shelfUnit', pos: [-0.3, 0, -11.5], size: [2.6, 2.9, 0.7], color: '#4a5560', mat: 'metal', hp: 5, pts: 100 });
for (let t = 0; t < 3; t++) {
  const bid = 'tallb' + t, y = 0.7 + t * 0.75, n = t < 2 ? 7 : 6;
  add({ id: bid, kind: 'shelf', pos: [-0.3, y, -11.5], size: [2.5, 0.05, 0.66], color: '#5a6570', mat: 'metal', hp: 2, pts: 20, on: 'tall' });
  for (let i = 0; i < n; i++) add({ kind: 'crate', pos: [-0.3 - (n - 1) * 0.18 + i * 0.36, y + 0.05, -11.5], size: [0.34, 0.34 + (i % 2) * 0.1, 0.34], on: bid, pts: 20 });
}
// 上: クレーンのフックに吊られたパレット(木箱 4 を乗せたまま)。1発で落ちて、下の山ごと潰す
add({ kind: 'pallet', pos: [-1.2, 2.9, -6.4], size: [1.2, 0.72, 1.0], hook: 1.4, drop: { damage: 4, radius: 1.1 }, pts: 100 });
// 奥の壁: シャッター(金属の壊せる壁 6×4)。60% 穴があくと崩れて、夕焼けの光が差しこむ
add({ id: 'shutter', kind: 'shutter', pos: [0, 0, -13.8], size: [5.2, 3.6, 0.1], grid: [6, 4, 1], color: '#8a8f98', collapseAt: 0.6, pts: 0, label: 'シャッターが崩れた!' });

export default {
  id: 'warehouse', no: 5,
  title: '箱の山', sub: '倉庫。木箱の山とドラム缶',
  color: '#5a4a2a',
  time: 60,
  // おかわり: 10秒から52秒まで 3秒ごとに 3個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 52, every: 3, n: 3 },
  waveKinds: ['crate', 'cardboard', 'barrel'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 1.8, 0.4], look: [0, 0.75, -7], fov: 66 },
  light: { sky: '#6a6a72', ground: '#2a2a2e', skyPower: 0.75, sun: [0.4, 1, 0.3], sunColor: '#ffb060', sunPower: 0.5, bg: '#141216',
    points: [{ pos: [-1.5, 4.2, -6], color: '#ff9a3a', power: 1.3, distance: 10 }, { pos: [1.5, 4.2, -10], color: '#ff9a3a', power: 1.3, distance: 10 }] },
  room: { floor: 'concrete', wall: '#5a5a60', ceiling: '#3a3a40', back: 'sunset', size: [12, 5.0, 16], frame: { z: -13.8, open: [-2.6, 2.6, 0, 3.6] } },
  bgm: { tempo: 96, key: 'D', mood: 'dark' },
  objects,
  links: [
    { when: 'destroyed', of: 'shutter', do: 'reveal', what: { sky: '#ffd9a0', ground: '#8a5a3a', power: 1.4, sunColor: '#ffc080', sunPower: 1.0, bg: '#2a1a2a' } },
  ],
};
