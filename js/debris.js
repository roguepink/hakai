// 破片(設計書 6 章): InstancedMesh のプール 3種(板切れ shard・塊 chunk・細長い splinter)。自前の物理(床だけ)。
//   いっぱいなら いちばん古いのを使い回す。1コマに新しく出す破片は 80 まで(超えた分は次のコマ)。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG } from './config.js';
import { Geo } from './parts.js';

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _c = new THREE.Color(), _white = new THREE.Color(0xffffff);
const SHAPES = { shard: [1, 0.12, 1], chunk: [1, 1, 1], splinter: [0.22, 0.22, 1] };

class Pool {
  constructor(shape, n, scene) {
    this.shape = SHAPES[shape]; this.n = n; this.next = 0; this.active = 0;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const im = new THREE.InstancedMesh(Geo.box, mat, n);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    for (let i = 0; i < n; i++) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); im.setColorAt(i, _white); }
    im.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(im); this.mesh = im;
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.rot = new Float32Array(n * 3); this.ang = new Float32Array(n * 3);
    this.life = new Float32Array(n); this.max = new Float32Array(n); this.size = new Float32Array(n); this.bounce = new Uint8Array(n);
    this.sparkle = new Uint8Array(n); this.grav = new Float32Array(n);
    this.r = new Float32Array(n); this.g = new Float32Array(n); this.b = new Float32Array(n);
  }
  dispose(scene) { scene.remove(this.mesh); this.mesh.dispose(); }
}

export const Debris = {
  pools: {}, scene: null, pending: [], budget: 0, count: 0,

  init(scene, prof) {
    this.scene = scene;
    this.setQuality(prof);
  },
  setQuality(prof) {
    for (const k in this.pools) this.pools[k].dispose(this.scene);
    const n = prof.debris;
    this.pools = { shard: new Pool('shard', Math.round(n * 0.45), this.scene), chunk: new Pool('chunk', Math.round(n * 0.35), this.scene), splinter: new Pool('splinter', Math.round(n * 0.2), this.scene) };
  },
  clear() {
    for (const k in this.pools) { const p = this.pools[k]; p.life.fill(0); p.active = 0; for (let i = 0; i < p.n; i++) { _m4.makeScale(0, 0, 0); p.mesh.setMatrixAt(i, _m4); } p.mesh.instanceMatrix.needsUpdate = true; }
    this.pending.length = 0; this.count = 0;
  },

  // 破片を出す。box = 物の箱(その中に散らす)。opt: { shape, life, color, sparkle, gravity, dir(Vector3), power }
  spawn(box, color, n, opt) {
    opt = opt || {};
    const shape = opt.shape || 'chunk';
    const c = _c.set(color || 0xffffff);
    const job = { shape, n, box: box.clone(), r: c.r, g: c.g, b: c.b, life: opt.life || 2, sparkle: !!opt.sparkle, gravity: opt.gravity != null ? opt.gravity : 1, dir: opt.dir ? opt.dir.clone() : null, power: opt.power || 1, size: opt.size || 0 };
    this.pending.push(job);
  },

  _emit(job, n) {
    const p = this.pools[job.shape] || this.pools.chunk;
    const b = job.box, w = b.max.x - b.min.x, h = b.max.y - b.min.y, d = b.max.z - b.min.z;
    const maxDim = Math.max(w, h, d);
    const base = job.size || Math.min(0.4, Math.max(0.05, maxDim * 0.18));
    for (let k = 0; k < n; k++) {
      const i = p.next; p.next = (p.next + 1) % p.n;
      const i3 = i * 3;
      p.pos[i3] = b.min.x + Math.random() * w; p.pos[i3 + 1] = b.min.y + Math.random() * h + 0.02; p.pos[i3 + 2] = b.min.z + Math.random() * d;
      const sp = (1.5 + Math.random() * 3) * job.power;
      let vx = (Math.random() - 0.5) * 2, vy = Math.random() * 1.2 + 0.3, vz = (Math.random() - 0.5) * 2;
      if (job.dir) { vx += job.dir.x * 1.2; vy += job.dir.y * 0.6; vz += job.dir.z * 1.2; }
      p.vel[i3] = vx * sp; p.vel[i3 + 1] = vy * sp; p.vel[i3 + 2] = vz * sp;
      p.rot[i3] = Math.random() * 6.28; p.rot[i3 + 1] = Math.random() * 6.28; p.rot[i3 + 2] = Math.random() * 6.28;
      p.ang[i3] = (Math.random() - 0.5) * 14; p.ang[i3 + 1] = (Math.random() - 0.5) * 14; p.ang[i3 + 2] = (Math.random() - 0.5) * 14;
      p.life[i] = p.max[i] = job.life * (0.8 + Math.random() * 0.4);
      p.size[i] = base * (0.5 + Math.random());
      p.bounce[i] = 0; p.sparkle[i] = job.sparkle ? 1 : 0; p.grav[i] = job.gravity;
      const v = 0.8 + Math.random() * 0.4;
      p.r[i] = Math.min(1, job.r * v); p.g[i] = Math.min(1, job.g * v); p.b[i] = Math.min(1, job.b * v);
      p.mesh.setColorAt(i, _c.setRGB(p.r[i], p.g[i], p.b[i]));
    }
    p.mesh.instanceColor.needsUpdate = true;
  },

  update(dt) {
    // 新しく出す(1コマ 80 まで)
    let budget = CONFIG.DEBRIS_PER_FRAME;
    while (this.pending.length && budget > 0) {
      const job = this.pending[0];
      const n = Math.min(job.n, budget);
      this._emit(job, n); job.n -= n; budget -= n;
      if (job.n <= 0) this.pending.shift();
    }
    const G = CONFIG.DEBRIS_GRAVITY;
    let total = 0;
    for (const key in this.pools) {
      const p = this.pools[key], sh = p.shape;
      let any = false;
      for (let i = 0; i < p.n; i++) {
        if (p.life[i] <= 0) continue;
        any = true; total++;
        const i3 = i * 3;
        p.life[i] -= dt;
        if (p.life[i] <= 0) { _m4.makeScale(0, 0, 0); p.mesh.setMatrixAt(i, _m4); continue; }
        p.vel[i3 + 1] -= G * p.grav[i] * dt;
        p.pos[i3] += p.vel[i3] * dt; p.pos[i3 + 1] += p.vel[i3 + 1] * dt; p.pos[i3 + 2] += p.vel[i3 + 2] * dt;
        const half = p.size[i] * 0.5 * sh[1];
        if (p.pos[i3 + 1] < half) {
          p.pos[i3 + 1] = half;
          if (p.bounce[i] < 3) { p.vel[i3 + 1] *= -CONFIG.DEBRIS_BOUNCE; p.vel[i3] *= CONFIG.DEBRIS_FRICTION; p.vel[i3 + 2] *= CONFIG.DEBRIS_FRICTION; p.bounce[i]++; p.ang[i3] *= 0.5; p.ang[i3 + 2] *= 0.5; }
          else { p.vel[i3] = p.vel[i3 + 1] = p.vel[i3 + 2] = 0; p.ang[i3] = p.ang[i3 + 1] = p.ang[i3 + 2] = 0; }
        }
        p.rot[i3] += p.ang[i3] * dt; p.rot[i3 + 1] += p.ang[i3 + 1] * dt; p.rot[i3 + 2] += p.ang[i3 + 2] * dt;
        const k = p.life[i] < 0.4 ? p.life[i] / 0.4 : 1;
        const s = p.size[i] * k;
        _e.set(p.rot[i3], p.rot[i3 + 1], p.rot[i3 + 2]); _q.setFromEuler(_e);
        _p.set(p.pos[i3], p.pos[i3 + 1], p.pos[i3 + 2]); _s.set(s * sh[0], s * sh[1], s * sh[2]);
        _m4.compose(_p, _q, _s); p.mesh.setMatrixAt(i, _m4);
        if (p.sparkle[i] && Math.random() < 0.12) {   // ガラスのきらめき
          const f = Math.random() < 0.5 ? 1.6 : 1;
          p.mesh.setColorAt(i, _c.setRGB(Math.min(1, p.r[i] * f), Math.min(1, p.g[i] * f), Math.min(1, p.b[i] * f)));
          p.mesh.instanceColor.needsUpdate = true;
        }
      }
      if (any) p.mesh.instanceMatrix.needsUpdate = true;
    }
    this.count = total;
  },
};
