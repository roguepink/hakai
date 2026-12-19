// ステージ9「ショールーム」(設計書 2-9)。高級車 3台。窓→ライト→ドア→ボンネットと部分ごとに壊していくと「大破」。
//   車 1台 = 21部品(1台で「1つ」と数える)。部品の 80% か ボディ HP 0 で大破: 跳ねる・窓が全部割れる・ボンネットが跳ね上がる・タイヤが転がる・白い煙(炎は出さない)。
const objects = [];
const add = (o) => { objects.push(o); return o; };

// 中央近: 赤いスポーツカー(回転台の上で ゆっくり回る。1周 20秒)
add({ id: 'red', kind: 'car', carType: 'sports', pos: [0, 0, -6.4], rot: [0, 0.75, 0], color: '#d0021b', turntable: { period: 20 }, group: 'cars' });
// 左中: 白いセダン / 右中: 黒い SUV(背が高い)
add({ id: 'white', kind: 'car', carType: 'sedan', pos: [-2.0, 0, -10.9], rot: [0, 0.6, 0], color: '#eef0f2', group: 'cars' });
add({ id: 'black', kind: 'car', carType: 'suv', pos: [2.05, 0, -11.0], rot: [0, -0.6, 0], color: '#1c1e24', group: 'cars' });
// 上: レールのスポットライト 6(落ちると下の車の部品をへこませる)
for (const [x, z] of [[-0.7, -6.2], [0.7, -6.6], [-2.0, -10.7], [2.05, -10.8], [0, -8.6], [0, -12.4]]) add({ kind: 'spot', pos: [x, 3.55, z], chain: 0.3, group: 'spots', drop: { damage: 2, radius: 1.0 } });
// 奥: ガラスのカーテンウォール 10(外は夜の街。割ると夜風でカタログが舞う)
for (let i = 0; i < 10; i++) add({ kind: 'glassPane', pos: [-4.5 + i * 1.0, 0, -13.4], size: [0.98, 3.8, 0.04], group: 'curtain', pts: 30, debris: { count: [22, 26], shape: 'shard' } });
// 左右の壁ぎわ: ガラスの間仕切り 4・トロフィーの台 3(トロフィー 6)・タイヤの展示 3山(12)
for (const [x, z] of [[-2.75, -7.0], [2.75, -7.0], [-3.6, -10.6], [3.6, -10.6]]) add({ kind: 'glassPane', pos: [x, 0, z], size: [1.5, 2.0, 0.04], rot: [0, Math.PI / 2, 0], pts: 30 });
const TR = [[-2.5, -8.6], [2.5, -8.6], [0, -12.7]];
TR.forEach(([x, z], k) => {
  const id = 'tp' + k;
  add({ id, kind: 'pedestal', pos: [x, 0, z], size: [0.7, 0.9, 0.5], color: '#202026', hp: 2, pts: 40 });
  add({ kind: 'trophy', pos: [x - 0.16, 0.9, z], size: [0.22, 0.45, 0.22], on: id });
  add({ kind: 'trophy', pos: [x + 0.17, 0.9, z], size: [0.18, 0.36, 0.18], color: '#c8ccd4', on: id });
});
for (const [x, z, n] of [[-3.5, -12.9, 3], [3.5, -12.9, 3], [-0.95, -12.7, 3]]) for (let i = 0; i < n; i++) add({ kind: 'tire', pos: [x, i * 0.25, z], size: [0.68, 0.25, 0.68], stack: 'tires' + x, pts: 20 });
// 受付の台とカタログ
add({ id: 'desk', kind: 'desk', pos: [1.0, 0, -12.7], size: [1.2, 0.8, 0.5], color: '#e8e8ee', mat: 'metal', hp: 3, pts: 60 });
add({ kind: 'papers', pos: [0.75, 0.8, -12.7], on: 'desk' });
add({ kind: 'papers', pos: [1.25, 0.8, -12.7], on: 'desk' });
add({ kind: 'monitor', pos: [1.0, 0.8, -12.85], size: [0.5, 0.38, 0.05], screen: 'logo', on: 'desk' });
// 飾り: 赤いアクセントの線・天井のレール・カーテンウォールの枠

for (const sx of [-1, 1]) add({ kind: 'decor', pos: [sx * 5.9, 0.15, -8], size: [0.05, 0.06, 15], color: '#ff2a3a' });
add({ kind: 'decor', pos: [0, 3.9, -8.5], size: [0.1, 0.08, 9], color: '#55555f' });
add({ kind: 'decor', pos: [0, 3.9, -6.4], size: [3, 0.08, 0.1], color: '#55555f' });
add({ kind: 'decor', pos: [0, 3.8, -13.4], size: [10.2, 0.2, 0.14], color: '#2a2a30' });

export default {
  id: 'showroom', no: 9,
  title: 'ショールーム', sub: '高級車3台。部分ごとに壊して大破',
  color: '#8a1a22',
  time: 60,
  // おかわり: 10秒から56秒まで 3秒ごとに 3個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 56, every: 3, n: 3 },
  waveKinds: ['trophy', 'monitor'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 2.15, 0.4], look: [0, 0.7, -7.5], fov: 66 },
  light: { sky: '#e8eef8', ground: '#202028', skyPower: 1.0, sun: [0.4, 1, 0.7], sunColor: '#ffffff', sunPower: 1.1, bg: '#05060c',
    points: [{ pos: [0, 3.2, -6.4], color: '#ffffff', power: 2.0, distance: 8, follows: 'spots' }, { pos: [0, 3.0, -10.2], color: '#ffe8d0', power: 1.6, distance: 9, follows: 'spots' }] },
  room: { floor: 'dark-marble', wall: '#2a2a32', ceiling: '#15151a', back: 'city-night', size: [12, 4.2, 16], frame: { z: -13.45, open: [-5, 5, 0, 3.8] } },
  bgm: { tempo: 118, key: 'E', mood: 'drive' },
  darken: { by: 'spots', min: 0.55 },
  objects,
  links: [
    { when: 'destroyed', of: 'curtain', count: 3, do: 'papers', what: { pos: [0, 1.6, -11.5], count: 26 } },   // 夜風でカタログが舞う
    { when: 'destroyed', of: 'curtain', count: 6, do: 'ambient', what: { sky: '#c8d4ff' } },
  ],
};
