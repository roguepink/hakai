// 演出(設計書 4 章): 火花・粉塵(Points 1つ)・トレーサー・着弾の輪(HTML)・穴とひびの貼り紙・煙の球・閃光。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG } from './config.js';
import { Geo, texture } from './parts.js';
import { Engine } from './engine.js';

const _v = new THREE.Vector3(), _c = new THREE.Color(), _scr = {}, _fp = new THREE.Vector3();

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
  // 花火の粒(専用の Points)・上がっていく玉・部屋が花火の色に照らされる
  fw: null, fwN: 0, fwNext: 0, shells: [], skyT: 0, skyMax: 0.3, skyK: 0.7, skyBase: new THREE.Color(), skyCol: new THREE.Color(),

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
    // ガラスのひび: 当たった所から 放射状に のびる線+まわりの輪(白い線・こい影)。4種類を つくって ばらす
    this.glassMats = [0, 1, 2, 3].map((v) => new THREE.MeshBasicMaterial({ map: texture('decal:glass' + v, 256, 256, (c, w, h) => {
      const R = 124, rays = [];
      const line = (pts, wd, col) => { c.strokeStyle = col; c.lineWidth = wd; c.lineJoin = 'round'; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts) c.lineTo(q[0], q[1]); c.stroke(); };
      const nr = 11 + v * 2;
      for (let i = 0; i < nr; i++) {   // 放射の線(ぎざぎざ・長さ ばらばら)
        const a0 = i / nr * 6.283 + (Math.random() - 0.5) * 0.35, len = R * (0.55 + Math.random() * 0.45), pts = [[128, 128]]; let a = a0, r = 0;
        while (r < len) { r += 9 + Math.random() * 14; a += (Math.random() - 0.5) * 0.22; pts.push([128 + Math.cos(a) * Math.min(r, len), 128 + Math.sin(a) * Math.min(r, len)]); }
        rays.push(pts);
        if (Math.random() < 0.6) { const k = 1 + ((Math.random() * (pts.length - 2)) | 0), b = a0 + (Math.random() < 0.5 ? 0.5 : -0.5), bl = 14 + Math.random() * 26; rays.push([pts[k], [pts[k][0] + Math.cos(b) * bl, pts[k][1] + Math.sin(b) * bl]]); }   // 枝わかれ
      }
      const rings = [];
      for (const rr of [0.22, 0.42, 0.66]) {   // 輪(くもの巣のように 線と線を つなぐ)
        const pts = []; for (let i = 0; i <= nr; i++) { if (Math.random() < 0.18 && pts.length) { rings.push(pts.splice(0)); continue; } const a = i / nr * 6.283, r2 = R * rr * (0.85 + Math.random() * 0.3); pts.push([128 + Math.cos(a) * r2, 128 + Math.sin(a) * r2]); }
        if (pts.length > 1) rings.push(pts);
      }
      for (const L of [...rays, ...rings]) line(L, 4.6, 'rgba(20,30,40,0.35)');   // 影
      for (const L of [...rays, ...rings]) line(L, 2.1, 'rgba(255,255,255,0.95)');   // 白い線
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 20); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(100, 100, 56, 56);   // まん中の 白い つぶれ
    }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide }));
    this.glassDecals = []; this.gNext = 0;
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(Geo.plane, this.glassMats[0]); m.visible = false; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); this.glassDecals.push(m); }
    this.decalMats = { hole, crack, dent };
    for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(Geo.plane, hole); m.visible = false; m.frustumCulled = false; this.decals.push(m); }
    // 煙・粉塵の球 16
    const pm = new THREE.MeshLambertMaterial({ color: 0xbbbbbb, transparent: true, opacity: 0.45, depthWrite: false });
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(Geo.sphere, pm.clone()); m.visible = false; m.frustumCulled = false; scene.add(m); this.puffs.push({ m, t: 0, max: 1, vy: 0 }); }
    // 着弾の輪 8(HTML)
    for (let i = 0; i < 8; i++) { const d = document.createElement('div'); d.className = 'ring'; layer.appendChild(d); this.rings.push(d); }
    this.flashEl = document.getElementById('flash');
    // 上がっていく花火の玉 10
    const sm = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(Geo.sphere, sm); m.visible = false; m.frustumCulled = false; scene.add(m); this.shells.push({ m, on: false }); }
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
    // 花火の粒(画質で 400 / 300 / 200)。光るように加算で描く
    if (this.fw) { this.scene.remove(this.fw); this.fw.geometry.dispose(); }
    const fn = this.fwN = prof.fwParticles || 300;
    const fg = new THREE.BufferGeometry();
    this.fwPos = new Float32Array(fn * 3); this.fwCol = new Float32Array(fn * 3); this.fwBase = new Float32Array(fn * 3); this.fwVel = new Float32Array(fn * 3);
    this.fwLife = new Float32Array(fn); this.fwMax = new Float32Array(fn); this.fwTw = new Uint8Array(fn);
    for (let i = 0; i < fn; i++) this.fwPos[i * 3 + 1] = -100;
    fg.setAttribute('position', new THREE.BufferAttribute(this.fwPos, 3).setUsage(THREE.DynamicDrawUsage));
    fg.setAttribute('color', new THREE.BufferAttribute(this.fwCol, 3).setUsage(THREE.DynamicDrawUsage));
    const dot = texture('fwdot', 32, 32, (c, w, h) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    this.fw = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.24, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    this.fw.frustumCulled = false; this.fw.renderOrder = 3; this.scene.add(this.fw); this.fwNext = 0;
  },
  clear() {
    for (let i = 0; i < this.pN; i++) { this.pLife[i] = 0; this.pPos[i * 3 + 1] = -100; }
    for (const d of this.decals) { d.visible = false; if (d.parent) d.parent.remove(d); }
    if (this.glassDecals) for (const d of this.glassDecals) { d.visible = false; d.userData.ci = -1; }
    for (const p of this.puffs) { p.m.visible = false; p.t = 0; }
    for (const t of this.tracers) { t.m.visible = false; t.t = 0; }
    for (let i = 0; i < this.fwN; i++) { this.fwLife[i] = 0; this.fwPos[i * 3 + 1] = -100; }
    if (this.fw) this.fw.geometry.attributes.position.needsUpdate = true;
    for (const sh of this.shells) { sh.on = false; sh.m.visible = false; }
    this.skyT = 0;
  },

  // 花火が開く: 粒を球の形に散らす。opt { speed, life, gold(きらきら), white(白をまぜる割合) }
  burst(p, color, n, opt) {
    opt = opt || {};
    const sp = opt.speed || 4, life = opt.life || 1.5, white = opt.white != null ? opt.white : 0.12;
    _c.set(color);
    n = Math.min(n, this.fwN);
    for (let k = 0; k < n; k++) {
      const i = this.fwNext; this.fwNext = (this.fwNext + 1) % this.fwN;
      const i3 = i * 3;
      const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), v = sp * (0.78 + Math.random() * 0.22);
      this.fwPos[i3] = p.x; this.fwPos[i3 + 1] = p.y; this.fwPos[i3 + 2] = p.z;
      this.fwVel[i3] = r * Math.cos(a) * v; this.fwVel[i3 + 1] = u * v; this.fwVel[i3 + 2] = r * Math.sin(a) * v;
      const w = Math.random() < white;
      this.fwBase[i3] = w ? 1 : Math.min(1, _c.r * 1.2); this.fwBase[i3 + 1] = w ? 1 : Math.min(1, _c.g * 1.2); this.fwBase[i3 + 2] = w ? 0.9 : Math.min(1, _c.b * 1.2);
      this.fwLife[i] = this.fwMax[i] = life * (0.75 + Math.random() * 0.5); this.fwTw[i] = opt.gold ? 1 : 0;
    }
  },
  // 花火の玉を打ち上げる。from から height 上がって time 秒で開く。opt { color, height, time, n, speed, life, zig, size, gold, onBurst(pos) }
  launch(from, opt) {
    let sh = this.shells.find((x) => !x.on);
    if (!sh) { sh = this.shells[0]; this._pop(sh); }   // いっぱい: いちばん古いのを すぐ開く
    this.shells.push(this.shells.splice(this.shells.indexOf(sh), 1)[0]);
    sh.on = true; sh.x0 = from.x; sh.y0 = from.y; sh.z0 = from.z; sh.t = 0; sh.opt = opt; sh.trailT = 0;
    sh.m.visible = true; sh.m.scale.setScalar(opt.size || 0.09); sh.m.position.copy(from);
  },
  _pop(sh) {
    const o = sh.opt; sh.on = false; sh.m.visible = false;
    _fp.copy(sh.m.position);
    this.burst(_fp, o.color, o.n || 100, o);
    if (o.onBurst) o.onBurst(_fp);
  },
  // 部屋全体を花火の色で一瞬照らす(hemisphere の色を 0.3秒だけ変える)
  skyFlash(color, k) {
    if (this.skyT <= 0) this.skyBase.copy(Engine.hemi.color);
    this.skyCol.set(color); this.skyT = this.skyMax = 0.3; this.skyK = k != null ? k : 0.7;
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

  // ガラスのひび(1発目): 当たった所に 放射状の ひびを 貼る。ci = その下の かたまり(割れたら 消す)
  glassCrack(point, normal, size, ci) {
    const d = this.glassDecals[this.gNext]; this.gNext = (this.gNext + 1) % this.glassDecals.length;
    d.material = this.glassMats[(Math.random() * this.glassMats.length) | 0];
    d.position.copy(point).addScaledVector(normal, 0.008);
    _v.copy(d.position).add(normal); d.lookAt(_v); d.rotation.z += Math.random() * 6.28;
    d.scale.setScalar(size); d.visible = true; d.userData.ci = ci;
    return d;
  },
  // 割れた板の ひびを すぐ消す(gone(ci) が true のもの)
  glassCrackClear(gone) {
    if (!this.glassDecals) return;
    for (const d of this.glassDecals) if (d.visible && (d.userData.ci < 0 || gone(d.userData.ci))) { d.visible = false; d.userData.ci = -1; }
  },
  // 下の ガラスが 割れた・落ちた ひびを 消す(state が 0 = まだ そこにある)
  glassCrackSync(state) {
    if (!this.glassDecals) return;
    for (const d of this.glassDecals) if (d.visible && (d.userData.ci < 0 || state[d.userData.ci] !== 0)) { d.visible = false; d.userData.ci = -1; }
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
    // 上がっていく玉
    for (const sh of this.shells) {
      if (!sh.on) continue;
      const o = sh.opt; sh.t += dt;
      const k = Math.min(1, sh.t / (o.time || 1.2)), e = 1 - (1 - k) * (1 - k);
      sh.m.position.set(sh.x0 + (o.zig ? Math.sin(sh.t * 17) * 0.22 * k + (o.drift || 0) * k : 0), sh.y0 + (o.height || 5) * e, sh.z0);
      sh.trailT -= dt;
      if (sh.trailT <= 0) { sh.trailT = 0.03; this.sparks(sh.m.position, o.big ? 3 : 1, 0xffc070, { speed: 0.35, gravity: 0.4, up: 0.1, life: o.big ? 0.6 : 0.35 }); }
      if (k >= 1) this._pop(sh);
    }
    // 花火の粒: 空気でゆっくりになり、少し落ちながら消えていく
    let fany = false;
    const drag = Math.max(0, 1 - 1.3 * dt);
    for (let i = 0; i < this.fwN; i++) {
      if (this.fwLife[i] <= 0) continue;
      fany = true;
      const i3 = i * 3;
      this.fwLife[i] -= dt;
      if (this.fwLife[i] <= 0) { this.fwPos[i3 + 1] = -100; continue; }
      this.fwVel[i3] *= drag; this.fwVel[i3 + 1] = this.fwVel[i3 + 1] * drag - 9.8 * 0.2 * dt; this.fwVel[i3 + 2] *= drag;
      this.fwPos[i3] += this.fwVel[i3] * dt; this.fwPos[i3 + 1] += this.fwVel[i3 + 1] * dt; this.fwPos[i3 + 2] += this.fwVel[i3 + 2] * dt;
      const r = this.fwLife[i] / this.fwMax[i];
      let b = r < 0.35 ? r / 0.35 : 1;
      if (this.fwTw[i] && Math.random() < 0.35) b *= 0.25;   // 金の尺玉は きらきら
      this.fwCol[i3] = this.fwBase[i3] * b; this.fwCol[i3 + 1] = this.fwBase[i3 + 1] * b; this.fwCol[i3 + 2] = this.fwBase[i3 + 2] * b;
    }
    if (fany) { this.fw.geometry.attributes.position.needsUpdate = true; this.fw.geometry.attributes.color.needsUpdate = true; }
    if (this.skyT > 0) {
      this.skyT -= realDt;
      if (this.skyT <= 0) Engine.hemi.color.copy(this.skyBase);
      else Engine.hemi.color.copy(this.skyBase).lerp(this.skyCol, this.skyK * this.skyT / this.skyMax);
    }
  },
};
