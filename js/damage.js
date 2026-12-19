// ★ダメージ(設計書 3 章)。純粋な計算: 物の hp を減らし、何が起きたかを events で返す。
//   events の type: 'dent' 'hole' 'crack' 'chip' 'break' 'drop' 'explode' 'roll' 'collapse' 'swing' 'detach'
//   見た目・音・破片は main が events を見て出す。
export const Damage = {
  hit(obj, amount, cause) {
    const ev = [];
    if (!obj.alive || obj.falling) return ev;
    const mat = obj.mat;
    const before = obj.hp;
    obj.hp -= amount;
    obj.hits = (obj.hits || 0) + 1;
    const dead = obj.hp <= 0;

    if (mat === 'boom') { ev.push({ type: 'explode', obj }); return ev; }
    if (mat === 'roll') {
      // roll.after: その回数 撃つまでは転がらない(美術館の大玉: 3発で台から転がり落ちる)
      if (!dead && obj.roll && obj.roll.after && obj.hits < obj.roll.after && !obj.rolling) { ev.push({ type: 'crack', obj }); return ev; }
      ev.push({ type: 'roll', obj, cause }); if (dead) ev.push({ type: 'break', obj, cause }); return ev;
    }
    if (mat === 'lamp') {
      if (dead) ev.push({ type: 'drop', obj, cause }); else ev.push({ type: 'swing', obj });
      return ev;
    }
    if (mat === 'wall') { ev.push({ type: 'hole', obj }); if (dead) ev.push({ type: 'break', obj, cause }); return ev; }
    // 吊り荷(照明以外で drop を持つ物): 壊れる代わりに落ちる。床で壊れる
    if (dead && obj.drop && !obj.dropped) { obj.dropped = true; ev.push({ type: 'drop', obj, cause }); return ev; }
    if (dead) { ev.push({ type: 'break', obj, cause }); return ev; }

    // まだ生きている: 素材ごとの 1発の見た目
    if (mat === 'wood' || mat === 'inst') ev.push({ type: obj.hits === 1 ? 'crack' : 'chip', obj });
    else if (mat === 'metal') ev.push({ type: obj.hits === 1 ? 'dent' : obj.hits === 2 ? 'hole' : 'detach', obj });
    else if (mat === 'stone') ev.push({ type: obj.hits === 1 ? 'crack' : 'chip', obj });
    else if (mat === 'soft') ev.push({ type: 'dent', obj });
    else if (mat === 'firework') ev.push({ type: 'crack', obj });   // 尺玉: 撃つたび ひび
    else if (mat === 'glass') ev.push({ type: 'crack', obj });      // 大きいガラス: 1発目は ひび
    else ev.push({ type: 'chip', obj });
    void before;
    return ev;
  },
};
