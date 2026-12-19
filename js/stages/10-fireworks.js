// ステージ10「打ち上げ!」(設計書 2-10)。花火工場。箱を撃つと花火が上がって、その光で隣の箱が誘発 → 連鎖の連鎖。最後に尺玉で金の大花火。
//   炎は出さない(光と白い煙だけ)。花火の粒は Points の専用プール(fx.js)。
const objects = [];
const add = (o) => { objects.push(o); return o; };
const FW = ['#e74c3c', '#3a8bff', '#2ecc71', '#f1c40f', '#b05cff'];

// 左右: 花火の玉の木箱(色の帯つき)。5-4-3 の山 × 2 = 24箱。下を撃つと上が落ちて、床で割れて上がる
function pile(name, cx, cz, s, ci) {
  [5, 4, 3].forEach((n, row) => {
    for (let i = 0; i < n; i++) add({ kind: 'fireworkBox', pos: [cx + (i - (n - 1) / 2) * s * 1.04, row * s, cz], size: [s, s, s], color: FW[(i + row + ci) % 5], stack: name, rot: [0, (i % 2 ? 0.06 : -0.05), 0] });
  });
}
pile('pileL', -1.55, -6.2, 0.42, 0);
pile('pileR', 1.55, -6.7, 0.42, 2);
// 中央: ロケット花火のラック 3(細い筒 30)
//   ラックの台も壊せる(壊すと 上のロケットが床に落ちて 次々に飛ぶ)
for (const [rx, rz] of [[-1.15, -8.6], [0, -8.2], [1.15, -8.6]]) {
  const rid = 'rr' + rx;
  add({ id: rid, kind: 'box', pos: [rx, 0, rz], size: [0.95, 0.5, 0.3], color: '#5a3a20', hp: 4, pts: 40 });
  for (let i = 0; i < 10; i++) add({ kind: 'rocket', pos: [rx - 0.41 + i * 0.092, 0.5, rz], size: [0.05, 0.62, 0.05], color: FW[(i + (rx > 0 ? 2 : 0)) % 5], lean: (i - 4.5) * 0.035, breakSound: 'rocket', on: rid });
}
// 上: 紙ちょうちん 8(暖かい光。1発でつぶれる)
for (let i = 0; i < 8; i++) { const row = i < 4 ? 0 : 1, k = i % 4; add({ kind: 'lantern', pos: [-1.95 + k * 1.3, 2.85 - row * 0.15, row ? -9.2 : -5.2], chain: 0.45 + row * 0.15, group: 'lanterns', color: k % 2 ? '#ff7a3a' : '#ffb040' }); }
// 中央奥: 巨大な尺玉(金色・5発で上がって、画面いっぱいの金の花火)
add({ id: 'shakuStand', kind: 'box', pos: [0, 0, -10.8], size: [1.3, 0.75, 1.3], color: '#3a2618', hp: 5, pts: 60 });   // 尺玉の台(壊せる)
add({ on: 'shakuStand', id: 'shaku', kind: 'shell', big: true, pos: [0, 0.75, -10.8], size: [1.25, 1.25, 1.25], color: '#e8b84a', hp: 5, pts: 300, breakSound: 'shakuUp', debris: { count: [6, 8], shape: 'chunk' } });
// 奥の壁: 壊せる板壁 7×4
add({ id: 'boards', kind: 'plank', pos: [0, 0, -13.0], size: [5.6, 3.2, 0.12], grid: [7, 4, 1], color: '#7a5434', pts: 0 });
// 奥の左右: 作業台 2・玉の棚 2(小さい玉 10 ずつ)・ドラム缶 6(灰・火薬ではない)
for (const sx of [-1, 1]) {
  const did = 'wb' + sx, uid = 'rack' + sx;
  add({ id: did, kind: 'desk', pos: [sx * 2.35, 0, -9.0], size: [1.3, 0.85, 0.7], color: '#8a6038', rot: [0, sx * Math.PI / 2, 0] });
  add({ kind: 'fireworkBox', pos: [sx * 2.35, 0.85, -8.7], size: [0.34, 0.3, 0.34], color: FW[sx > 0 ? 4 : 1], on: did, pts: 60 });
  add({ kind: 'cardboard', pos: [sx * 2.35, 0.85, -9.3], size: [0.4, 0.3, 0.4], on: did });
  add({ id: uid, kind: 'shelfUnit', pos: [sx * 2.55, 0, -11.0], size: [1.3, 1.6, 0.4], color: '#5a3a20', rot: [0, -sx * Math.PI / 2, 0] });
  for (let t = 0; t < 2; t++) {
    const bid = uid + 'b' + t, y = 0.5 + t * 0.6;
    add({ id: bid, kind: 'shelf', pos: [sx * 2.55, y, -11.0], size: [1.2, 0.04, 0.36], color: '#6b4a28', on: uid, rot: [0, -sx * Math.PI / 2, 0] });
    for (let i = 0; i < 5; i++) add({ kind: 'shell', pos: [sx * 2.55, y + 0.04, -11.45 + i * 0.22], size: [0.18, 0.18, 0.18], color: FW[(i + t + (sx > 0 ? 1 : 0)) % 5], on: bid });
  }
  for (let i = 0; i < 3; i++) add({ kind: 'barrel', pos: [sx * (1.95 + (i % 2) * 0.62), 0, -12.1 - (i > 1 ? 0.6 : 0)], size: [0.55, 0.85, 0.55], color: ['#7d838c', '#6a7078', '#8e949c'][i] });
}
// 飾り: 屋根の梁(屋根の一部が開いている)・ちょうちんの綱
for (const z of [-4.6, -8.0, -11.6]) add({ kind: 'decor', pos: [0, 4.6, z], size: [8, 0.22, 0.22], color: '#2a1a10' });
add({ kind: 'decor', pos: [0, 3.35, -5.2], size: [5.2, 0.02, 0.02], color: '#3a2a20' });
add({ kind: 'decor', pos: [0, 3.35, -9.2], size: [5.2, 0.02, 0.02], color: '#3a2a20' });

export default {
  id: 'fireworks', no: 10,
  title: '打ち上げ!', sub: '花火工場。箱を撃つと花火が上がる',
  color: '#1a2a6a',
  time: 60,
  // おかわり: 10秒から52秒まで 3秒ごとに 3個ずつ、床の空いた所へ降ってくる(残りが2個以下なら早めに)。
  //   [{ t: 12, n: 6, kinds: ['crate'] }, …] と1つずつ書いてもよい。種類は waveKinds か、床に置ける小さめの物から自動
  waves: { from: 10, to: 52, every: 3, n: 3 },
  waveKinds: ['fireworkBox', 'rocket'],   // おかわりの種類: 割れる・鳴る・1〜2発で気持ちよく壊れる物(転がる物は入れない)
  camera: { pos: [0, 1.6, 0.4], look: [0, 2.15, -7], fov: 70 },
  light: { sky: '#8a9ad8', ground: '#2a1a14', skyPower: 0.85, sun: [0.2, 1, 0.6], sunColor: '#c8d0ff', sunPower: 0.45, bg: '#081030',
    points: [{ pos: [0, 2.6, -5.4], color: '#ff9a4a', power: 1.6, distance: 8, follows: 'lanterns' }, { pos: [0, 2.5, -9.4], color: '#ffa860', power: 1.4, distance: 8, follows: 'lanterns' }] },
  room: { floor: 'wood', wall: '#3a2a22', ceiling: '#1a1210', back: 'night-sky', size: [12, 9, 15], open: true },
  bgm: { tempo: 132, key: 'C', mood: 'festival' },
  darken: { by: 'lanterns', min: 0.6 },
  finalHint: { id: 'shaku', text: '尺玉をねらえ!', at: 5 },   // 残り5秒で尺玉が残っていたら
  objects,
  links: [],
};
