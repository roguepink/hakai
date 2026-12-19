// ★素材の表(設計書 3 章)。純粋なデータ。画面・音・保存には触らない。
//   hp: 何発で壊れるか / pts: 基本の点 / debris: 破片(数の範囲・形・寿命) / sound: 壊れた音 / hitSound: 1発ごとの音
//   shape: 'shard'(薄い板切れ) 'chunk'(塊) 'splinter'(細長い板)
export const MATS = {
  glass:    { hp: 1, pts: 10,  debris: { count: [12, 24], shape: 'shard',    life: 2.0 }, sound: 'glass',  sparkle: true },
  bottle:   { hp: 1, pts: 15,  debris: { count: [8, 14],  shape: 'chunk',    life: 1.8 }, sound: 'bottle', water: 6 },
  wood:     { hp: 2, pts: 20,  debris: { count: [6, 16],  shape: 'splinter', life: 2.2 }, sound: 'wood',   hitSound: 'crack' },
  metal:    { hp: 3, pts: 30,  debris: { count: [4, 10],  shape: 'chunk',    life: 2.5 }, sound: 'metal',  hitSound: 'dent', sparks: 20 },
  stone:    { hp: 2, pts: 80,  debris: { count: [10, 20], shape: 'chunk',    life: 2.5 }, sound: 'stone',  hitSound: 'stone', dust: 8 },
  lamp:     { hp: 1, pts: 50,  debris: { count: [20, 24], shape: 'shard',    life: 2.0 }, sound: 'glass',  drop: { damage: 2, radius: 0.9 }, sparkle: true },
  wall:     { hp: 1, pts: 5,   debris: { count: [3, 3],   shape: 'chunk',    life: 2.0 }, sound: 'wallHit', collapsePts: 200 },
  soft:     { hp: 1, pts: 10,  debris: { count: [6, 6],   shape: 'shard',    life: 1.5, gravity: 0.3 }, sound: 'soft' },
  boom:     { hp: 1, pts: 100, debris: { count: [10, 10], shape: 'chunk',    life: 2.5 }, sound: 'boom',   sparks: 60 },
  roll:     { hp: 3, pts: 50,  debris: { count: [10, 20], shape: 'chunk',    life: 2.5 }, sound: 'stone',  hitSound: 'stone' },
  inst:     { hp: 2, pts: 40,  debris: { count: [6, 16],  shape: 'splinter', life: 2.2 }, sound: 'wood',   hitSound: 'crack' },
  firework: { hp: 1, pts: 100, debris: { count: [6, 10],  shape: 'splinter', life: 1.5 }, sound: 'fwUp' },
};

// 大きさ(箱の最長辺)→ 点の係数(設計書 9-1)
export function sizeK(maxDim, table) {
  for (const [lim, k] of table) if (maxDim <= lim) return k;
  return 4;   // 特大は本来 pts を個別に書く。書かれていなければ 大 と同じ
}
