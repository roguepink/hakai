// ステージ3「音の鳴る店」(設計書 2-3)。楽器店。壊すと楽器の音が鳴る。ピアノの脚を3本折ると胴が落ちて大音響。
const objects = [];
const add = (o) => { objects.push(o); return o; };
const GUITAR_COLORS = ['#c0392b', '#f1c40f', '#1f6fb2', '#ffffff', '#2c3e50', '#e67e22', '#8e44ad', '#27ae60'];

// 近左: ドラムセット(9部品に展開)/ 近右: グランドピアノ(白鍵 8・屋根・胴・脚 3 に展開)
add({ id: 'drums', kind: 'drumKit', pos: [-1.05, 0, -4.4], color: '#c0392b', group: 'drums' });
add({ id: 'piano', kind: 'piano', pos: [1.0, 0, -5.3], color: '#141418', group: 'piano' });
// 中: ギターのラック(8本が斜めに並ぶ)+ ラックの横棒(金属)
for (let i = 0; i < 8; i++) add({ kind: 'guitar', pos: [-1.54 + i * 0.44, 0, -7.2], size: [0.42, 1.05, 0.1], color: GUITAR_COLORS[i], lean: -0.2, note: i * 2 });
add({ kind: 'rail', pos: [0, 0.55, -7.38], size: [3.8, 0.04, 0.04], flat: true, pts: 20 });
// マイクスタンド 2(金属の細い棒)
add({ kind: 'rail', pos: [-0.35, 0, -6.2], size: [0.03, 1.5, 0.03] });
add({ kind: 'rail', pos: [2.2, 0, -6.4], size: [0.03, 1.5, 0.03] });
// ラックの両脇: アンプ(2段積み × 左右)+ 奥にもう 2台
for (const sx of [-1, 1]) {
  const id = 'amp' + (sx < 0 ? 'L' : 'R');
  add({ id, kind: 'amp', pos: [sx * 2.15, 0, -7.0], size: [0.6, 0.5, 0.36], color: '#1e1c1a' });
  add({ kind: 'amp', pos: [sx * 2.15, 0.5, -7.0], size: [0.56, 0.44, 0.34], color: '#2a2622', on: id });
  add({ kind: 'amp', pos: [sx * 2.5, 0, -8.6], size: [0.7, 0.6, 0.4], color: '#1e1c1a' });
}
// 右中: 机にシンセ(キーボード)と楽譜 / 左中: レコードの棚(棚板 2・レコード 6)
add({ id: 'tbl', kind: 'table', pos: [2.5, 0, -9.6], size: [1.0, 0.75, 0.6], color: '#5a3a20' });
add({ kind: 'keyboard', pos: [2.5, 0.75, -9.6], size: [0.9, 0.06, 0.3], color: '#2e2e36', on: 'tbl', mat: 'inst', sound: 'piano', note: 4, hp: 1, pts: 30 });
add({ kind: 'papers', pos: [2.15, 0.75, -9.35], on: 'tbl' });
add({ kind: 'papers', pos: [2.9, 0.75, -9.85], on: 'tbl' });
add({ id: 'rec', kind: 'shelfUnit', pos: [-2.6, 0, -9.0], size: [1.2, 1.5, 0.35], color: '#5a3a20', hp: 3, pts: 60 });
for (let t = 0; t < 2; t++) {
  const bid = 'recB' + t, y = 0.45 + t * 0.5;
  add({ id: bid, kind: 'shelf', pos: [-2.6, y, -9.0], size: [1.1, 0.04, 0.33], color: '#6b4a28', on: 'rec' });
  for (let i = 0; i < 3; i++) add({ kind: 'books', pos: [-2.95 + i * 0.35, y + 0.04, -9.0], size: [0.3, 0.3, 0.1], color: ['#b04a4a', '#3a6ab0', '#d4a640'][(i + t) % 3], on: bid });
}
// 奥: 金管の壁(棚 2段+上に 10本: チューバ 2・ホルン 4・トランペット 4)。棚板を撃つと上の金管が落ちる
add({ id: 'bw', kind: 'shelfUnit', pos: [0, 0, -11.4], size: [3.8, 2.4, 0.44], color: '#3a2a1a', hp: 4, pts: 60 });
add({ id: 'bw1', kind: 'shelf', pos: [0, 0.9, -11.4], size: [3.7, 0.05, 0.42], color: '#4a3a2a', on: 'bw' });
add({ id: 'bw2', kind: 'shelf', pos: [0, 1.7, -11.4], size: [3.7, 0.05, 0.42], color: '#4a3a2a', on: 'bw' });
add({ kind: 'brass', shape: 'tuba', pos: [-1.3, 0.95, -11.4], size: [0.55, 0.75, 0.55], on: 'bw1', note: 0, pts: 60 });
add({ kind: 'brass', shape: 'tuba', pos: [1.3, 0.95, -11.4], size: [0.55, 0.75, 0.55], on: 'bw1', note: 2, pts: 60 });
add({ kind: 'brass', shape: 'horn', pos: [-0.45, 0.95, -11.4], size: [0.5, 0.36, 0.3], on: 'bw1', note: 4 });
add({ kind: 'brass', shape: 'horn', pos: [0.45, 0.95, -11.4], size: [0.5, 0.36, 0.3], on: 'bw1', note: 5 });
for (let i = 0; i < 4; i++) add({ kind: 'brass', shape: 'trumpet', pos: [-1.35 + i * 0.9, 1.75, -11.4], size: [0.6, 0.18, 0.18], on: 'bw2', note: 7 + i });
add({ kind: 'brass', shape: 'horn', pos: [-0.9, 2.4, -11.4], size: [0.5, 0.36, 0.3], on: 'bw', note: 3 });
add({ kind: 'brass', shape: 'horn', pos: [0.9, 2.4, -11.4], size: [0.5, 0.36, 0.3], on: 'bw', note: 6 });
// 奥の両脇: 大きなドラ(右)と ハープ(左)
add({ kind: 'gong', pos: [2.7, 0, -10.6], size: [1.3, 2.4, 0.3] });
add({ kind: 'harp', pos: [-2.7, 0, -10.4], size: [0.9, 1.7, 0.4] });
// 奥の壁に掛けたギター 4
for (let i = 0; i < 4; i++) { const x = [-3.6, -3.0, 3.0, 3.6][i]; add({ kind: 'guitar', pos: [x, 1.3, -12.6], size: [0.46, 1.15, 0.1], color: GUITAR_COLORS[(i + 3) % 8], lean: 0, note: i * 3 }); }
// 上: 舞台のスポットライト 4(落下。落ちた先の物を壊す)
for (const [x, z] of [[-1.05, -4.4], [1.0, -5.3], [0, -7.2], [0, -11.0]]) add({ kind: 'spot', pos: [x, 3.1, z], chain: 0.3, group: 'spots' });

export default {
  id: 'music', no: 3,
  title: '音の鳴る店', sub: '楽器店。壊すと楽器の音が鳴る',
  color: '#7a2a2a',
  time: 60,
  // おかわり: 10秒から52秒まで 3秒ごとに 2個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 52, every: 3, n: 2 },
  waveKinds: ['brass', 'guitar', 'keyboard'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 1.8, 0.4], look: [0, 0.75, -7], fov: 66 },
  // 主役(ピアノ・ドラム・金管)がはっきり見えるように明るく(3人目の係で直した)
  light: { sky: '#fff0dc', ground: '#7a4a40', skyPower: 1.35, sun: [0.2, 1, 0.8], sunColor: '#ffe6c4', sunPower: 1.0, bg: '#1c1212',
    points: [{ pos: [0, 2.9, -5], color: '#ffe2b0', power: 1.8, distance: 9, follows: 'spots' }, { pos: [0, 2.8, -10.2], color: '#ffd090', power: 1.6, distance: 9 }] },
  room: { floor: 'carpet-red', wall: '#7a5248', ceiling: '#5a4038', back: '#4a3028', size: [10, 3.6, 14] },
  bgm: { tempo: 116, key: 'A', mood: 'groove' },
  comboTone: 'piano',          // コンボの上昇音が このステージだけ ピアノの音色
  darken: { by: 'spots', min: 0.6 },
  objects,
  links: [],
};
