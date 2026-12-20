// 7面「ライブハウス」(v2)。仮の面(作る係が作りこむ)。書き方は docs/stage-guide-v2.md
export default {
  id: 'v2-live', no: 7,
  title: 'ライブハウス', sub: 'ステージを 鳴らしてこわす',
  color: '#5a2a6a', time: 60, hp: 1.36, backdrop: 'dark',
  camera: { pos: [0, 1.62, 0.35], look: [0, 1.12, -7], fov: 60 },
  light: { sky: '#e8ecf4', ground: '#4a4640', skyPower: 0.55, sunPower: 0.0, bg: '#07080c',
    points: [{ pos: [0, 2.2, -3.0], color: '#fff3de', power: 6, distance: 11 }, { pos: [0, 2.2, -9.5], color: '#fff3de', power: 6, distance: 11 }] },
  spot: { pos: [0, 3.0, -4.5], target: [0, 0, -6.5], power: 60, angle: 1.15 },
  blast: 0.52,
  bgm: { tempo: 112, key: 'D', mood: 'light' },
  room: { x0: -4, x1: 4, zf: 0.8, zb: -13.6, h: 3.3, wall: 0xc9c5bc, windowsB: [[-3.4, -0.6], [0.6, 3.4]],
    pillarX: [-2.3, 2.3], pillarZ: [-3.6, -7.1, -10.6], lampX: [-1.15, 1.15], lampZ: [-4.0, -7.0, -10.0] },
  props: {},
  items: [['table', 0, -5, 0], ['boxes', 0, -8, 0, { n: 3 }]],
};
