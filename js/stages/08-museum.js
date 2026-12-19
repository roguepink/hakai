// ステージ8「静かな彫刻」(設計書 2-8)。美術館。天窓を割るとガラスが降って下の彫刻を巻きこむ。大玉を転がすと陳列ケースをなぎ倒す。
const objects = [];
const add = (o) => { objects.push(o); return o; };
const WHITE = '#f4f2ee', PASTEL = ['#9ad6ff', '#ffc3d8', '#c8f0b0', '#fff0a0', '#d8c0ff', '#a0f0e8'];

// 近左: 台座の上の大きな石の球(3発で台から転がり落ちて、奥へ少し右に転がる)
add({ id: 'ped1', kind: 'pedestal', pos: [-1.05, 0, -4.9], size: [1.0, 0.85, 1.0] });
add({ id: 'ball', kind: 'statueBall', pos: [-1.05, 0.85, -4.9], size: [1.15, 1.15, 1.15], color: '#cfc8ba', on: 'ped1', roll: { speed: 5.5, dir: [0.1, 0, -1], hitPad: 0.15, after: 3, off: true } });
// 近右: 積み木の彫刻(石の立方体 5)
add({ id: 'cubes', kind: 'statueCubes', pos: [1.1, 0, -5.1] });
// 中: 金属のらせん・ガラスのプリズムの塔(6段)・大きな輪
add({ kind: 'spiral', pos: [-0.95, 0, -7.6], size: [0.9, 2.8, 0.9] });
for (let i = 0; i < 6; i++) add({ kind: 'prism', pos: [0.3, i * 0.44, -7.7], size: [0.52 - i * 0.04, 0.44, 0.52 - i * 0.04], color: PASTEL[i], stack: 'prism' });
add({ kind: 'ring', pos: [1.45, 0, -7.4], size: [1.3, 1.45, 0.16], rot: [0, -0.35, 0] });
// 中の上: 吊りモビール(落ちる)
add({ kind: 'mobile', pos: [0.1, 3.3, -6.2], size: [1.7, 1.0, 1.7], chain: 1.1 });
// 左右の壁: 壊せる白い壁(崩れると隣の部屋の絵が見える)+ 抽象画 6
add({ id: 'wallL', kind: 'wall', pos: [-2.35, 0, -9.4], size: [0.2, 4.0, 4.6], grid: [1, 4, 5], color: WHITE, collapseAt: 0.6, pts: 0 });
add({ id: 'wallR', kind: 'wall', pos: [2.35, 0, -9.4], size: [0.2, 4.0, 4.6], grid: [1, 4, 5], color: WHITE, collapseAt: 0.6, pts: 0 });
for (let i = 0; i < 3; i++) {
  add({ kind: 'painting', pos: [-2.2, 1.15, -7.9 - i * 1.5], size: [1.0, 1.25, 0.06], art: i, color: '#3a2a1a', rot: [0, Math.PI / 2, 0], on: 'wallL' });
  add({ kind: 'painting', pos: [2.2, 1.15, -7.9 - i * 1.5], size: [1.0, 1.25, 0.06], art: i + 1, color: '#3a2a1a', rot: [0, -Math.PI / 2, 0], on: 'wallR' });
}
// 両脇の小さな台座 2(小さな彫刻)
for (const [x, sh] of [[-2.0, 'cone'], [2.0, 'box']]) { const id = 'sp' + x; add({ id, kind: 'pedestal', pos: [x, 0, -6.0], size: [0.5, 1.0, 0.5] }); add({ kind: 'sculpture', pos: [x, 1.0, -6.0], size: [0.3, 0.45, 0.3], shape: sh, on: id, color: '#c9c2b4' }); }
// 奥: ガラスの陳列ケース 3(小さい彫刻 9)
const SH = ['sphere', 'cone', 'box'];
for (let k = 0; k < 3; k++) {
  const x = -1.6 + k * 1.6;
  add({ id: 'mcase' + k, kind: 'glassCase', pos: [x, 0, -11.9], size: [1.1, 1.5, 0.62], base: 0.45, color: '#2e2e36', group: 'cases' });
  for (let i = 0; i < 3; i++) add({ kind: 'sculpture', pos: [x - 0.32 + i * 0.32, 0.45, -11.9], size: [0.2, 0.32, 0.2], shape: SH[(i + k) % 3], color: ['#d6d0c4', '#b0a898', '#e8e0d0'][(i + k) % 3], on: 'mcase' + k + 'B' });
}
// ベンチ(美術館の長いす)
add({ kind: 'bench', pos: [0.9, 0, -10.0], size: [1.4, 0.5, 0.45], color: '#8a6a48' });
// 天井: 天窓 12(割れるとガラスが真下に降る)
for (const z of [-6.6, -8.1, -9.6, -11.1]) for (const x of [-1.45, 0, 1.45]) add({ kind: 'skylight', pos: [x, 5.36, z], size: [1.32, 0.05, 1.32], group: 'skylights' });
// 飾り: 天窓の枠・隣の部屋の絵(壁が崩れると見える)・入口のロープ
add({ kind: 'decor', pos: [0, 5.3, -8.85], size: [4.5, 0.06, 0.08], color: '#9a9aa4' });
for (const z of [-7.35, -8.85, -10.35]) add({ kind: 'decor', pos: [0, 5.32, z], size: [4.5, 0.05, 0.06], color: '#9a9aa4' });
// 隣の部屋の絵(壁が崩れると見える): 本物の絵にして撃てるように(割合には入れない)
for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) {
  add({ kind: 'painting', pos: [sx * 5.85, 1.0, -7.4 - i * 1.9], size: [1.1, 1.4, 0.06], art: (i * 2 + (sx > 0 ? 1 : 0)) % 4, color: '#5a3a20', rot: [0, -sx * Math.PI / 2, 0], hp: 1, countAs: 0, pts: 20 });
}

export default {
  id: 'museum', no: 8,
  title: '静かな彫刻', sub: '美術館。天窓が降ってくる',
  color: '#5a6a7a',
  time: 60,
  // おかわり: 10秒から52秒まで 3秒ごとに 3個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 52, every: 3, n: 3 },
  waveKinds: ['sculpture', 'prism'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 1.7, 0.4], look: [0, 1.6, -7], fov: 68 },
  light: { sky: '#ffffff', ground: '#dce6f0', skyPower: 1.15, sun: [0.3, 1, 0.8], sunColor: '#ffffff', sunPower: 0.85, bg: '#dfe8f0',
    points: [{ pos: [0, 4.6, -8.5], color: '#e8f4ff', power: 0.8, distance: 9 }, { pos: [0, 2.5, -11.5], color: '#fff4e0', power: 0.7, distance: 6 }] },
  room: { floor: 'tile', wall: '#e9e4da', ceiling: '#f0f0ec', back: '#ece8e0', size: [12, 5.4, 15] },
  bgm: { tempo: 84, key: 'Eb', mood: 'elegant' },
  brighten: { by: 'skylights', max: 1.6 },    // 天窓を割るほど 光が強く差しこむ
  objects,
  links: [
    { when: 'destroyed', of: 'wallL', do: 'reveal', what: { power: 1.05 } },
    { when: 'destroyed', of: 'wallR', do: 'reveal', what: { power: 1.1 } },
  ],
};
