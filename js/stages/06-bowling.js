// ステージ6「ストライク!」(設計書 2-6)。ボウリング場。ボールを撃つと転がってピンを倒す。10本全部で「ストライク!」。
const objects = [];
const add = (o) => { objects.push(o); return o; };
const LANES = [-1.6, 0, 1.6], LANE_IDS = ['L', 'C', 'R'];
const BALL_COLORS = ['#2244aa', '#c0392b', '#1e8449', '#8e44ad', '#f39c12', '#111111', '#e84393', '#16a085'];

// レーン 3本(板 3枚ずつ・木)と、奥のピン 10本×3(三角)。ピンは隣へ倒れる(spark)
LANES.forEach((lx, li) => {
  for (let k = 0; k < 3; k++) add({ kind: 'laneBoard', pos: [lx, 0, -5.6 - k * 3.2], size: [1.0, 0.03, 3.2], pts: 20 });
  const grp = 'pins' + LANE_IDS[li];
  const rows = [[0], [-0.15, 0.15], [-0.3, 0, 0.3], [-0.45, -0.15, 0.15, 0.45]];
  rows.forEach((xs, r) => xs.forEach((dx) => add({ kind: 'pin', pos: [lx + dx, 0.03, -12.3 - r * 0.3], group: grp, pts: 30 })));
  // ピンの上のスコアのモニター
  add({ kind: 'tv', pos: [lx, 2.5, -12.2], size: [1.0, 0.55, 0.06], screen: 'scoreboard', pts: 40 });
  // ボール返却(2個ずつ・撃つと奥へ転がる)
  for (const dx of [-0.25, 0.25]) add({ kind: 'ball', pos: [lx + dx, 0, -4.6], size: [0.22, 0.22, 0.22], color: BALL_COLORS[(li * 2 + (dx > 0 ? 1 : 0)) % 8], roll: { speed: 6, dir: [0, 0, -1], hitPad: 0.36 } });
});
add({ kind: 'decor', shape: 'box', pos: [0, 3.05, -12.2], size: [5.6, 0.12, 0.12], color: '#2a2230' });
add({ kind: 'rail', pos: [0, 0.08, -3.35], size: [4.4, 0.05, 0.05], flat: true, color: '#9a9aa4', pts: 20 });
add({ kind: 'rail', pos: [0, 0.08, -3.15], size: [4.4, 0.05, 0.05], flat: true, color: '#9a9aa4', pts: 20 });
// 左: 自動販売機 2(ガラスを割ると缶 12 が転がり出てピンへ)、ゲーム機 2
add({ id: 'vendA', kind: 'vending', pos: [-2.5, 0, -7.0], color: '#d6453a', rollDir: [0.35, 0, -1], group: 'vend' });
add({ id: 'vendB', kind: 'vending', pos: [-2.6, 0, -8.4], color: '#2f6fd6', rollDir: [0.4, 0, -1], group: 'vend' });
add({ kind: 'arcade', pos: [-2.7, 0, -9.9], size: [0.7, 1.7, 0.7], color: '#2b2440', screen: 'logo' });
add({ kind: 'arcade', pos: [-2.8, 0, -11.1], size: [0.7, 1.7, 0.7], color: '#402440', screen: 'noise' });
// 右: ボール棚 2(ボール 4 ずつ。撃つと落ちて、レーンへ転がる)、ベンチ 2
for (let t = 0; t < 2; t++) {
  const bid = 'bs' + t, y = 0.45 + t * 0.55;
  add({ id: bid, kind: 'shelf', pos: [2.35, y, -6.6], size: [1.7, 0.05, 0.4], color: '#5a3a20', hp: 2, pts: 20, rot: [0, Math.PI / 2, 0] });
  for (let i = 0; i < 4; i++) add({ kind: 'ball', pos: [2.35, y + 0.05, -7.2 + i * 0.4], size: [0.22, 0.22, 0.22], color: BALL_COLORS[(i + t * 4 + 3) % 8], on: bid, roll: { speed: 5.5, dir: [-0.5, 0, -1], hitPad: 0.36 } });
}
// ボール棚の細い柱 3(壊せる・割合には入れない)
for (const z of [-6.6, -5.75, -7.45]) add({ kind: 'rail', pos: [2.35, 0, z], size: [0.06, 1.0, 0.06], color: '#3a3a40', hp: 1, pts: 10, countAs: 0, noFoot: true });
// レーンの手前: 待ち合いのいす 6(金属)と 小さなテーブル 2(カップ)
// (前は 手前に いすを6つ置いたが、スマホの縦長では 画面の外・レーンの上になったので やめた)
for (const x of [-1.95, 1.95]) { const id = 'ct' + x; add({ id, kind: 'table', pos: [x, 0, -5.4], size: [0.6, 0.7, 0.6], color: '#2a2230', hp: 2 }); add({ kind: 'cup', pos: [x - 0.1, 0.7, -5.4], size: [0.09, 0.12, 0.09], color: '#ffffff', on: id }); add({ kind: 'cup', pos: [x + 0.12, 0.7, -5.35], size: [0.09, 0.12, 0.09], color: '#ff9ad6', on: id }); }
// 奥の上: スコアの小さなモニター 3 と トロフィーの棚
add({ id: 'trs', kind: 'shelf', pos: [0, 1.3, -14.2], size: [2.4, 0.05, 0.3], color: '#5a3a20', hp: 2, pts: 20 });
for (let i = 0; i < 5; i++) add({ kind: 'trophy', pos: [-0.9 + i * 0.45, 1.35, -14.2], size: [0.2, 0.38, 0.2], on: 'trs' });
add({ kind: 'bench', pos: [2.8, 0, -9.2], size: [1.3, 0.8, 0.45], color: '#8a5a2a', rot: [0, -Math.PI / 2, 0] });
add({ kind: 'bench', pos: [2.9, 0, -10.8], size: [1.3, 0.8, 0.45], color: '#8a5a2a', rot: [0, -Math.PI / 2, 0] });
// 上: ネオン管の看板 3(1発ごとに 1文字消える)、ミラーボール(落下。床で鏡の破片 40)
add({ kind: 'neon', text: 'STRIKE', pos: [0, 2.85, -9.6], size: [2.6, 0.62, 0.1], color: '#ff4fd8', group: 'neons', pts: 60 });
add({ kind: 'neon', text: '★', pos: [-2.3, 2.9, -8.2], size: [0.6, 0.6, 0.1], color: '#ffd166', group: 'neons', pts: 20 });
add({ kind: 'neon', text: 'GO!', pos: [2.3, 2.9, -8.2], size: [1.2, 0.6, 0.1], color: '#5ef2ff', group: 'neons', pts: 30 });
add({ id: 'mirror', kind: 'mirrorBall', pos: [0, 2.3, -6.2], size: [0.6, 0.6, 0.6], chain: 0.7, group: 'mirror', pts: 150 });

export default {
  id: 'bowling', no: 6,
  title: 'ストライク!', sub: 'ボウリング場。ボールが転がってピンを倒す',
  color: '#4a1a6a',
  time: 60,
  // おかわり: 10秒から52秒まで 3秒ごとに 3個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 52, every: 3, n: 3 },
  waveKinds: ['pin', 'cup', 'trophy'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 1.8, 0.4], look: [0, 0.75, -7], fov: 66 },
  light: { sky: '#b89cff', ground: '#1a1020', skyPower: 0.85, sun: [0, 1, 0.4], sunColor: '#ff9ad6', sunPower: 0.4, bg: '#0a0612',
    points: [{ pos: [0, 2.6, -6.2], color: '#ffffff', power: 1.0, distance: 8, follows: 'mirror' }, { pos: [0, 2.8, -9.6], color: '#ff4fd8', power: 1.1, distance: 9, follows: 'neons' }] },
  room: { floor: 'dark-marble', wall: '#1c1626', ceiling: '#0c0a12', back: '#17111f', size: [12, 4.0, 17] },
  bgm: { tempo: 124, key: 'G', mood: 'groove' },
  darken: { by: 'neons', min: 0.35 },
  objects,
  links: [
    { when: 'destroyed', of: 'pinsL', count: 'all', do: 'strike' },
    { when: 'destroyed', of: 'pinsC', count: 'all', do: 'strike' },
    { when: 'destroyed', of: 'pinsR', count: 'all', do: 'strike' },
    { when: 'destroyed', of: 'mirror', do: 'ambient', what: { power: 0.45 } },
  ],
};
