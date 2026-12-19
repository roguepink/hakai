// ★巻きこみ(設計書 3-2): 支え・積み荷・落下物・爆発・転がり。step(dt) で落下物・転がる物を進め、当たったら onHit を呼ぶ。
//   見た目・音・点は main が onHit / onLand / onExplode で出す。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG } from './config.js';
import { World } from './world.js';

const _c = new THREE.Vector3(), _tmp = [];
// 床に落ちたら必ず割れる素材(割れ物・照明・壁のかけら・花火)。木・布・楽器・金属は FALL_BREAK_DAMAGE だけ受けて床に残る(連鎖を「1つから1つ未満」に)
const BREAK_ON_LAND = { glass: 1, bottle: 1, lamp: 1, wall: 1, firework: 1 };

export const Chain = {
  falling: [], rolling: [], timers: [],
  onHit: null,      // (target, point, dmg, rec) 落下物・転がる物・爆発が当たった
  onLand: null,     // (rec) 落下物が床に着いた(rec.obj は まだ alive)
  onExplode: null,  // (obj) 爆発した
  onCollapse: null, // (wall) 壁が崩れた

  clear() { this.falling.length = 0; this.rolling.length = 0; this.timers.length = 0; },

  // 落下物にする(照明・支えを失った物・積み荷)。dmg/radius は 当たった物へ
  drop(obj, dmg, radius, cause) {
    if (!obj.alive || obj.falling || !obj.group) return null;
    const rec = { obj, vy: 0, dmg: dmg != null ? dmg : 1, radius: radius != null ? radius : obj.radius, hit: new Set(), t: 0, cause: cause || 'chain', y0: obj.group.position.y };
    obj.falling = rec;
    if (this.falling.length >= CONFIG.DROP_MAX) {   // 多すぎ: いちばん古いのを即座に床へ
      const old = this.falling.shift(); this._land(old);
    }
    this.falling.push(rec);
    for (const d of World.dependentsOf(obj)) this.drop(d, 1, d.radius, cause);   // 棚板ごと落ちる: 乗っている皿・上に積んだ箱も一緒に
    return rec;
  },

  // 壊れた物の上に乗っていた物・同じ stack で上の物を落とす。返り値: 落とした数
  release(obj, cause) {
    const deps = World.dependentsOf(obj);
    let n = 0;
    for (const d of deps) { if (this.drop(d, 1, d.radius, cause || 'chain')) n++; }
    return n;
  },

  // 爆発の予約(0.15秒後)
  scheduleExplode(obj, delay) {
    if (obj._boomScheduled) return; obj._boomScheduled = true;
    this.timers.push({ t: delay != null ? delay : 0.15, fn: () => { if (this.onExplode) this.onExplode(obj); } });
  },

  // 壁ブロックの崩れ: 残りのブロックを落とす
  collapse(wall, cause) {
    if (wall._collapsing) return; wall._collapsing = true;
    // 残りのブロックは 手前(カメラの方)へ倒れこみながら落ちる(崩れたのが分かるように)
    for (const b of wall.blocks) if (b.alive) { const r = this.drop(b, 1, b.radius * 0.8, cause || 'collapse'); if (r) { r.vz = 1.2 + Math.random() * 1.6; r.vy = 0.5 + Math.random() * 1.2; r.spin = (Math.random() - 0.5) * 6; } }
    if (this.onCollapse) this.onCollapse(wall);   // main が World.destroy(wall) で「壊した数」に入れる(ここで alive を消すと数えられない)
  },

  roll(obj, dir, speed, hitPad) {
    if (!obj.alive || !obj.group) return;
    const L = Math.hypot(dir[0], dir[2]) || 1;
    const rec = { obj, vx: dir[0] / L * speed, vz: dir[2] / L * speed, hit: new Set(), hitPad: hitPad, sndT: 0 };
    obj.rolling = rec; this.rolling.push(rec);
    return rec;
  },

  step(dt) {
    // 予約
    for (let i = this.timers.length - 1; i >= 0; i--) { const t = this.timers[i]; t.t -= dt; if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); } }
    // 落下物
    //   ※ 当たった先で新しい落下物が増え、DROP_MAX で古いのが押し出されることがある。配列の番号は使わず、写しで回して rec で消す
    //     (前は番号がずれて、床に着かないまま「落ちている途中」で止まる物が出た = 99% で止まる原因)
    for (const rec of this.falling.slice()) {
      if (this.falling.indexOf(rec) < 0) continue;
      const o = rec.obj;
      if (!o.alive) { this._remove(rec); o.falling = null; continue; }
      rec.t += dt;
      rec.vy -= CONFIG.DROP_GRAVITY * dt;
      const g = o.group;
      g.position.y += rec.vy * dt;
      g.rotation.z += (rec.cause === 'drop' ? 0.6 : 0.2) * dt * (o.idx % 2 ? 1 : -1);
      if (rec.vz) { g.position.z += rec.vz * dt; g.rotation.x += (rec.spin || 2) * dt; }
      o.center.set(g.position.x, g.position.y + o.size[1] / 2, g.position.z);
      const k = Math.min(1, Math.max(0.3, 1 - g.position.y / Math.max(0.5, rec.y0)));
      World.setShadow(o, g.position.x, 0.006, g.position.z, 0.6 + k * 0.8);
      // 当たり(球)
      _c.copy(o.center);
      // 照明・吊り荷(drop)は 決めた半径で。棚から落ちた物・積み荷は 真下だけ(横の物まで削らない)
      const r = rec.cause === 'drop' ? Math.max(rec.radius, o.radius) + 0.05 : o.radius * 0.6;
      World.hitTargets(_c, r, o, _tmp);
      for (const t of _tmp) {
        if (rec.hit.has(t) || t.wall === undefined && false) continue;
        if (t.box.max.y > o.center.y + 0.3) continue;    // 横にある高い物はすり抜けない程度に: 当たるのは 自分より下にある物だけ
        rec.hit.add(t);
        if (this.onHit) this.onHit(t, t.center, rec.dmg, rec);
        if (this.falling.indexOf(rec) < 0) break;   // 押し出されて もう床に着いた
      }
      if (this.falling.indexOf(rec) < 0) continue;
      if (g.position.y <= 0) { this._remove(rec); this._land(rec); }
    }
    // 転がる物
    for (let i = this.rolling.length - 1; i >= 0; i--) {
      const rec = this.rolling[i], o = rec.obj, g = o.group;
      if (!o.alive) { this.rolling.splice(i, 1); o.rolling = null; continue; }
      g.position.x += rec.vx * dt; g.position.z += rec.vz * dt;
      g.rotation.x -= Math.hypot(rec.vx, rec.vz) / Math.max(0.05, o.radius) * dt;
      const f = CONFIG.ROLL_FRICTION * dt;
      const sp = Math.hypot(rec.vx, rec.vz);
      if (sp <= f || sp < 0.2) { this.rolling.splice(i, 1); o.rolling = null; World.refreshBox(o); continue; }
      rec.vx -= rec.vx / sp * f; rec.vz -= rec.vz / sp * f;
      o.center.set(g.position.x, g.position.y + o.size[1] / 2, g.position.z);
      World.setShadow(o, g.position.x, 0.006, g.position.z, 1);
      rec.sndT = (rec.sndT || 0) - dt;
      World.hitTargets(o.center, o.radius + (rec.hitPad != null ? rec.hitPad : 0.05), o, _tmp);
      for (const t of _tmp) {
        if (rec.hit.has(t)) continue;
        if (t.box.max.y < o.center.y - o.radius * 0.5) continue;    // 床に敷いた板(レーン)の上は転がるだけ
        rec.hit.add(t); if (this.onHit) this.onHit(t, t.center, 1, rec);
      }
    }
  },

  _remove(rec) { const j = this.falling.indexOf(rec); if (j >= 0) this.falling.splice(j, 1); },

  // 保険: 落下の記録が消えたのに「落ちている途中」のままの物を床へ(1秒に1回 main が呼ぶ)
  fixStuck(objects) {
    for (const o of objects) if (o.alive && o.falling && this.falling.indexOf(o.falling) < 0) this._land(o.falling);
  },

  _land(rec) {
    const o = rec.obj;
    o.falling = null;
    if (!o.alive) return;
    o.group.position.y = 0;
    if (this.onLand) this.onLand(rec, !!BREAK_ON_LAND[o.mat]);
  },
};
