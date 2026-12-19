// 演出(設計書 4 章): 火花・粉塵(Points 1つ)・トレーサー・着弾の輪(HTML)・穴とひびの貼り紙・煙の球・閃光。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG } from './config.js';
import { Geo, texture } from './parts.js';
import { Engine } from './engine.js';

const _v = new THREE.Vector3(), _c = new THREE.Color(), _scr = {};

export const Fx = {
  scene: null, layer: null,
  // 火花
  pts: null, pN: 0, pPos: null, pCol: null, pVel: null, pLife: null, pMax: null, pGrav: null, pNext: 0,
  // トレーサー
  tracers: [], tNext: 0,
  // 貼り紙(穴・ひび)
  decals: [], dNext: 0,
  // 煙・粉塵の球
  puffs: [], puffNext: 0,
  // 着弾の輪(HTML)
  rings: [], rNext: 0,
  flashEl: null, flashT: 0,

  init(scene, layer, prof) {
    this.scene = scene; this.layer = layer;
    this.setQuality(prof);
    // トレーサー 4本
    const tm = new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(Geo.box, tm); m.visible = false; m.frustumCulled = false; scene.add(m); this.tracers.push({ m, t: 0 }); }
    // 穴・ひびの貼り紙 48枚
    const hole = new THREE.MeshBasicMaterial({ map: texture('decal:hole', 32, 32, (c, w, h) => { const g = c.createRadialGradient(16, 16, 2, 16, 16, 16); g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.5, 'rgba(10,10,10,0.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const crack = new THREE.MeshBasicMaterial({ map: texture('decal:crack', 64, 64, (c, w, h) => { c.strokeStyle = 'rgba(20,10,0,0.9)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + Math.random(); c.beginPath(); c.moveTo(32, 32); let x = 32, y = 32; for (let k = 0; k < 3; k++) { x += Math.cos(a + (Math.random() - 0.5)) * 10; y += Math.sin(a + (Math.random() - 0.5)) * 10; c.lineTo(x, y); } c.stroke(); } }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const dent = new THREE.MeshBasicMaterial({ map: texture('decal:dent', 32, 32, (c, w, h) => { const g = c.createRadialGradient(16, 16, 1, 16, 16, 16); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.decalMats = { hole, crack, dent };
    for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(Geo.plane, hole); m.visible = false; m.frustumCulled = false; this.decals.push(m); }
    // 煙・粉塵の球 16
    const pm = new THREE.MeshLambertMaterial({ color: 0xbbbbbb, transparent: true, opacity: 0.45, depthWrite: false });
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(Geo.sphere, pm.clone()); m.visible = false; m.frustumCulled = false; scene.add(m); this.puffs.push({ m, t: 0, max: 1, vy: 0 }); }
    // 着弾の輪 8(HTML)
    for (let i = 0; i < 8; i++) { const d = document.createElement('div'); d.className = 'ring'; layer.appendChild(d); this.rings.push(d); }
    this.flashEl = document.getElementById('flash');
  },

  setQuality(prof) {
    if (this.pts) { this.scene.remove(this.pts); this.pts.geometry.dispose(); }
    const n = this.pN = prof.sparks;
    const g = new THREE.BufferGeometry();
    this.pPos = new Float32Array(n * 3); this.pCol = new Float32Array(n * 3); this.pVel = new Float32Array(n * 3);
    this.pLife = new Float32Array(n); this.pMax = new Float32Array(n); this.pGrav = new Float32Array(n); this.pSize = new Float32Array(n);
    for (let i = 0; i < n; i++) this.pPos[i * 3 + 1] = -100;
    g.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, sizeAttenuation: true });
    this.pts = new THREE.Points(g, mat); this.pts.frustumCulled = false; this.scene.add(this.pts);
    this.pNext = 0;
  },
  clear() {
    for (let i = 0; i < this.pN; i++) { this.pLife[i] = 0; this.pPos[i * 3 + 1] = -100; }
    for (const d of this.decals) { d.visible = false; if (d.parent) d.parent.remove(d); }
    for (const p of this.puffs) { p.m.visible = false; p.t = 0; }
    for (const t of this.tracers) { t.m.visible = false; t.t = 0; }
  },

  // 火花 / 粉塵 / 水の粒。opt { speed, gravity, spread, up, life }
  sparks(point, n, color, opt) {
    opt = opt || {};
    const sp = opt.speed || 3, gr = opt.gravity != null ? opt.gravity : 1, up = opt.up != null ? opt.up : 0.5, life = opt.life || 0.35;
    _c.set(color);
    for (let k = 0; k < n; k++) {
      const i = this.pNext; this.pNext = (this.pNext + 1) % this.pN;
      const i3 = i * 3;
      this.pPos[i3] = point.x; this.pPos[i3 + 1] = point.y; this.pPos[i3 + 2] = point.z;
      const a = Math.random() * 6.283, r = Math.random() * sp;
      this.pVel[i3] = Math.cos(a) * r; this.pVel[i3 + 1] = (Math.random() * up + 0.2) * sp; this.pVel[i3 + 2] = Math.sin(a) * r;
      if (opt.normal) { this.pVel[i3] += opt.normal.x * sp * 0.8; this.pVel[i3 + 1] += opt.normal.y * sp * 0.8; this.pVel[i3 + 2] += opt.normal.z * sp * 0.8; }
      const v = 0.7 + Math.random() * 0.5;
      this.pCol[i3] = Math.min(1, _c.r * v); this.pCol[i3 + 1] = Math.min(1, _c.g * v); this.pCol[i3 + 2] = Math.min(1, _c.b * v);
      this.pLife[i] = this.pMax[i] = life * (0.6 + Math.random() * 0.8); this.pGrav[i] = gr;
    }
  },
  dust(point, n) { this.sparks(point, n || 5, 0x9a9a9a, { speed: 0.8, gravity: 0.3, up: 0.8, life: 0.5 }); },
  water(point, n) { this.sparks(point, n || 6, 0x6fc3ff, { speed: 1.6, gravity: 1.5, up: 1.0, life: 0.5 }); },

  // 銃口 → 着弾点の線(0.06秒)
  tracer(from, to) {
    if (!Engine.prof.tracer) return;
    const t = this.tracers[this.tNext]; this.tNext = (this.tNext + 1) % this.tracers.length;
    const m = t.m;
    const len = from.distanceTo(to);
    m.position.copy(from).lerp(to, 0.5);
    m.lookAt(to);
    m.scale.set(0.006, 0.006, len);
    m.visible = true; t.t = CONFIG.TRACER_SEC;
  },

  // 貼り紙(穴・ひび・へこみ)を物に貼る
  decal(obj, point, normal, type, size) {
    if (!obj.group) return;
    const d = this.decals[this.dNext]; this.dNext = (this.dNext + 1) % this.decals.length;
    if (d.parent) d.parent.remove(d);
    d.material = this.decalMats[type] || this.decalMats.hole;
    d.visible = true;
    d.position.copy(point).addScaledVector(normal, 0.006);
    _v.copy(point).add(normal); d.lookAt(_v);
    d.scale.setScalar(size || 0.12);
    d.rotation.z += Math.random() * 6.28;   // 向きをばらす(lookAt の後)
    obj.group.attach(d);
  },

  // 煙・粉塵の球
  puff(point, size, color, life) {
    const p = this.puffs[this.puffNext]; this.puffNext = (this.puffNext + 1) % this.puffs.length;
    p.m.visible = true; p.m.position.copy(point); p.m.position.x += (Math.random() - 0.5) * 0.2; p.m.position.z += (Math.random() - 0.5) * 0.2;
    p.m.material.color.set(color || 0xaaaaaa); p.m.material.opacity = 0.45;
    p.size = size || 0.4; p.m.scale.setScalar(p.size * 0.3); p.t = p.max = life || 1.0; p.vy = 0.4 + Math.random() * 0.3;
  },

  // 着弾の輪(HTML・0.15秒)
  ring(point, big) {
    Engine.project(point, _scr); if (_scr.z > 1) return;
    const d = this.rings[this.rNext]; this.rNext = (this.rNext + 1) % this.rings.length;
    d.style.left = _scr.x + 'px'; d.style.top = _scr.y + 'px';
    d.classList.remove('go'); d.classList.toggle('big', !!big);
    void d.offsetWidth; d.classList.add('go');
  },

  // 画面の閃光(白・0.1秒)
  flash(k) { if (!this.flashEl) return; this.flashT = 0.1; this.flashEl.style.opacity = Math.min(0.85, k || 0.6); },

  update(dt, realDt) {
    // 火花
    const n = this.pN, G = 9.8;
    let any = false;
    for (let i = 0; i < n; i++) {
      if (this.pLife[i] <= 0) continue;
      any = true;
      const i3 = i * 3;
      this.pLife[i] -= dt;
      if (this.pLife[i] <= 0) { this.pPos[i3 + 1] = -100; continue; }
      this.pVel[i3 + 1] -= G * this.pGrav[i] * dt;
      this.pPos[i3] += this.pVel[i3] * dt; this.pPos[i3 + 1] += this.pVel[i3 + 1] * dt; this.pPos[i3 + 2] += this.pVel[i3 + 2] * dt;
      if (this.pPos[i3 + 1] < 0.01) { this.pPos[i3 + 1] = 0.01; this.pVel[i3 + 1] *= -0.3; }
    }
    if (any) { this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true; }
    for (const t of this.tracers) if (t.t > 0) { t.t -= realDt; if (t.t <= 0) t.m.visible = false; }
    for (const p of this.puffs) {
      if (p.t <= 0) continue;
      p.t -= dt; if (p.t <= 0) { p.m.visible = false; continue; }
      const k = 1 - p.t / p.max;
      p.m.scale.setScalar(p.size * (0.3 + k * 1.2)); p.m.position.y += p.vy * dt; p.m.material.opacity = 0.45 * (1 - k);
    }
    if (this.flashT > 0) { this.flashT -= realDt; if (this.flashT <= 0) this.flashEl.style.opacity = 0; }
  },
};
