// ステージ4「モニターの壁」(設計書 2-4)。電器店。30台のテレビの壁。火花が隣へ飛び火して連鎖。
const objects = [];
const add = (o) => { objects.push(o); return o; };
const SCREENS = ['colorbar', 'noise', 'graph', 'logo'];

// 奥の壁: テレビ 5列×6段 = 30台(z -11、y 0.5〜5.2)。後ろは暗い奥の壁(前の「壊せない黒い板」はやめた)
for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
  add({ kind: 'tv', pos: [-2.4 + c * 1.2, 0.5 + r * 0.8, -11.0], size: [1.1, 0.68, 0.06], screen: SCREENS[(r * 5 + c) % 4], group: 'tvs', pts: 40,
    spark: { chance: 0.35, radius: 0.85, delay: 0.25 } });
}
// 中: ガラスの陳列ケース 4(中にスマホ 3 ずつ)
for (let i = 0; i < 4; i++) {
  const x = -1.8 + i * 1.2, z = -7.0;
  add({ id: 'case' + i, kind: 'glassCase', pos: [x, 0, z], size: [1.0, 1.4, 0.6], base: 0.35, color: '#2a2a33', group: 'cases' });
  for (let k = 0; k < 3; k++) add({ kind: 'phone', pos: [x - 0.3 + k * 0.3, 0.35, z], stand: 0.12, screenColor: ['#5ee0ff', '#ff9ad6', '#9dff8a'][(i + k) % 3], on: 'case' + i + 'B' });
}
// 中左: 冷蔵庫 3(金属 4発: へこみ→穴→扉が外れる)/ 中右: 洗濯機 3(窓ガラス 1発+金属 3発)
for (let i = 0; i < 3; i++) {
  add({ kind: 'fridge', pos: [-2.5, 0, -8.3 - i * 1.15], size: [0.8, 1.8, 0.7], color: ['#dfe3e8', '#c9ced6', '#eef0f3'][i], rot: [0, Math.PI / 2, 0] });
  add({ kind: 'washer', pos: [2.5, 0, -8.3 - i * 1.0], size: [0.6, 0.85, 0.6], rot: [0, -Math.PI / 2, 0] });
}
// 近: スピーカーの塔 2(左右)、レジ台(机+レジ)、ノートパソコンの机(モニター 5)
add({ kind: 'speaker', pos: [-1.7, 0, -4.3], size: [0.4, 1.3, 0.35] });
add({ kind: 'speaker', pos: [1.7, 0, -4.3], size: [0.4, 1.3, 0.35] });
add({ id: 'cnt', kind: 'desk', pos: [0.1, 0, -4.4], size: [1.0, 0.9, 0.5], color: '#44444c', hp: 3, pts: 60 });
add({ kind: 'register', pos: [0.1, 0.9, -4.45], on: 'cnt' });
add({ id: 'ltbl', kind: 'desk', pos: [0, 0, -5.8], size: [2.6, 0.75, 0.6], color: '#d8d8dc', hp: 4, pts: 60 });
for (let i = 0; i < 5; i++) add({ kind: 'monitor', pos: [-1.0 + i * 0.5, 0.75, -5.85], size: [0.42, 0.3, 0.04], screen: SCREENS[(i + 1) % 4], on: 'ltbl', pts: 30 });
// 電子レンジ 2×2(右手前)と ダンボールの山 2×2×2(左手前)
add({ id: 'mw1', kind: 'microwave', pos: [2.2, 0, -6.6], size: [0.5, 0.3, 0.4] });
add({ id: 'mw2', kind: 'microwave', pos: [2.75, 0, -6.6], size: [0.5, 0.3, 0.4] });
add({ kind: 'microwave', pos: [2.2, 0.3, -6.6], size: [0.5, 0.3, 0.4], on: 'mw1' });
add({ kind: 'microwave', pos: [2.75, 0.3, -6.6], size: [0.5, 0.3, 0.4], on: 'mw2' });
for (let k = 0; k < 4; k++) {
  const x = -2.55 + (k % 2) * 0.55, z = -6.4 - ((k / 2) | 0) * 0.55, id = 'cb' + k;
  add({ id, kind: 'cardboard', pos: [x, 0, z], size: [0.5, 0.45, 0.5] });
  add({ kind: 'cardboard', pos: [x, 0.45, z], size: [0.48, 0.42, 0.48], on: id });
}
// 上: LED のライン照明 4(長い棒。落ちると 陳列ケースを横一列まとめて割る)
for (const [x, z] of [[-1.2, -7.0], [1.2, -7.0], [-1.2, -5.2], [1.2, -5.2]]) add({ kind: 'ledBar', pos: [x, 3.2, z], size: [2.3, 0.05, 0.08], group: 'leds' });

export default {
  id: 'tvwall', no: 4,
  title: 'モニターの壁', sub: '電器店。30台のテレビの壁',
  color: '#1f3a6a',
  time: 60,
  // おかわり: 10秒から52秒まで 3秒ごとに 2個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 52, every: 3, n: 2 },
  waveKinds: ['phone', 'microwave', 'monitor', 'register'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 1.8, 0.4], look: [0, 0.75, -7], fov: 66 },
  light: { sky: '#cfe3ff', ground: '#3a3f4a', skyPower: 1.0, sun: [-0.2, 1, 0.5], sunColor: '#dfeeff', sunPower: 0.7, bg: '#06080f',
    points: [{ pos: [0, 3.0, -6.5], color: '#ffffff', power: 1.0, distance: 8, follows: 'leds' }, { pos: [0, 3.2, -9.5], color: '#3dff8a', power: 0.6, distance: 9 }] },
  room: { floor: 'tile', wall: '#dfe4ec', ceiling: '#eef1f6', back: '#15161c', size: [12, 6.5, 14] },
  bgm: { tempo: 120, key: 'E', mood: 'groove' },
  darken: { by: 'tvs', min: 0.25 },
  objects,
  links: [],
};
