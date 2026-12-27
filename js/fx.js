// 演出(設計書 4 章): 火花・粉塵(Points 1つ)・トレーサー・着弾の輪(HTML)・穴とひびの貼り紙・煙の球・閃光。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG } from './config.js';
import { Geo, texture } from './parts.js';
import { Engine } from './engine.js';

const _v = new THREE.Vector3(), _c = new THREE.Color(), _scr = {}, _fp = new THREE.Vector3();

// 光る丸い点(足して描く)。soft = ふんわり大きな光(着弾の光)、そうでなければ 芯の明るい 火花
function glowPointMaterial(minPx, soft) {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 600 }, uMin: { value: minPx } },
    vertexShader: `attribute float aSize; attribute float aAlpha; uniform float uScale; uniform float uMin; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float px = aSize * uScale / max(0.05, -mv.z); gl_PointSize = clamp(px, uMin, 360.0);
        vC = color; vA = aAlpha * min(1.0, px / uMin); }`,
    fragmentShader: soft
      ? `varying vec3 vC; varying float vA; void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
          float a = pow(1.0 - r, 2.2) + 0.6 * pow(max(0.0, 1.0 - r * 2.6), 2.0); gl_FragColor = vec4(vC * a * vA, 1.0); }`
      : `varying vec3 vC; varying float vA; void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
          float a = pow(1.0 - r, 1.6); float core = smoothstep(0.45, 0.0, r); gl_FragColor = vec4((vC + core * 0.6) * a * vA, 1.0); }`,
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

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
    // トレーサー 4本(光る線。足して描く・だんだん細く うすく)
    for (let i = 0; i < 4; i++) { const tm = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); const m = new THREE.Mesh(Geo.box, tm); m.visible = false; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.tracers.push({ m, t: 0, len: 1 }); }
    this._initGlow(scene);
    // 床を走る 衝撃の輪(大きな崩れ・部屋クリア)2つ
    this.waves = [];
    const wtex = texture('fx:wave', 128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 30, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(255,255,255,0.15)'); g.addColorStop(0.9, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: wtex, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.waves.push({ m, t: 0, max: 0.6, r: 6 }); }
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
    if (this.streak) { this.scene.remove(this.streak); this.streak.geometry.dispose(); }
    const n = this.pN = Math.round((prof.sparks || 200) * 1.6);
    const g = new THREE.BufferGeometry();
    this.pPos = new Float32Array(n * 3); this.pCol = new Float32Array(n * 3); this.pVel = new Float32Array(n * 3); this.pBase = new Float32Array(n * 3);
    this.pLife = new Float32Array(n); this.pMax = new Float32Array(n); this.pGrav = new Float32Array(n); this.pSize = new Float32Array(n); this.pAlpha = new Float32Array(n); this.pTw = new Uint8Array(n); this.pStreak = new Float32Array(n);
    for (let i = 0; i < n; i++) this.pPos[i * 3 + 1] = -100;
    g.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.pSize, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.pAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.pts = new THREE.Points(g, glowPointMaterial(2.0)); this.pts.frustumCulled = false; this.pts.renderOrder = 4; this.scene.add(this.pts);
    this.pNext = 0;
    // 光の筋: 火花の 頭 → しっぽ(速さの向き)。カメラに 向いた 細い帯(頭が太く しっぽが細い)。速い火花ほど 長い
    const sg = new THREE.BufferGeometry();
    this.sPos = new Float32Array(n * 12); this.sCol = new Float32Array(n * 12);
    for (let i = 0; i < n * 4; i++) this.sPos[i * 3 + 1] = -100;
    const idx = new (n * 4 > 65535 ? Uint32Array : Uint16Array)(n * 6);
    for (let i = 0; i < n; i++) { const v = i * 4, k = i * 6; idx[k] = v; idx[k + 1] = v + 1; idx[k + 2] = v + 2; idx[k + 3] = v + 1; idx[k + 4] = v + 3; idx[k + 5] = v + 2; }
    sg.setIndex(new THREE.BufferAttribute(idx, 1));
    sg.setAttribute('position', new THREE.BufferAttribute(this.sPos, 3).setUsage(THREE.DynamicDrawUsage));
    sg.setAttribute('color', new THREE.BufferAttribute(this.sCol, 3).setUsage(THREE.DynamicDrawUsage));
    this.streak = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.streak.frustumCulled = false; this.streak.renderOrder = 4; this.scene.add(this.streak);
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
    this.fw = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.11, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
    this.fw.frustumCulled = false; this.fw.renderOrder = 3; this.scene.add(this.fw); this.fwNext = 0;
  },
  clear() {
    for (let i = 0; i < this.pN; i++) { this.pLife[i] = 0; this.pPos[i * 3 + 1] = -100; this.pAlpha[i] = 0; }
    if (this.sPos) { for (let i = 0; i < this.pN * 4; i++) this.sPos[i * 3 + 1] = -100; this.streak.geometry.attributes.position.needsUpdate = true; }
    if (this.bigGlow) for (const b of this.bigGlow) { b.t = 0; b.s.visible = false; }
    if (this.conf) { this.conf.life.fill(0); this.conf.any = true; }
    if (this.gl) { for (let i = 0; i < this.glN; i++) { this.glLife[i] = 0; this.glAlpha[i] = 0; } this.gl.geometry.attributes.aAlpha.needsUpdate = true; }
    if (this.waves) for (const w of this.waves) { w.t = 0; w.m.visible = false; }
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
      const v = 0.75 + Math.random() * 0.5;
      this.pBase[i3] = _c.r * v; this.pBase[i3 + 1] = _c.g * v; this.pBase[i3 + 2] = _c.b * v;
      this.pLife[i] = this.pMax[i] = life * (0.6 + Math.random() * 0.8); this.pGrav[i] = gr;
      this.pSize[i] = (opt.size || 0.045) * (0.6 + Math.random() * 0.8); this.pTw[i] = opt.tw ? 1 : 0; this.pAlpha[i] = 1;
      this.pStreak[i] = opt.streak != null ? opt.streak : 0.03;
    }
    this._pAny = true;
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
    m.scale.set(0.014, 0.014, len);
    m.visible = true; t.t = t.max = Math.max(0.08, CONFIG.TRACER_SEC); m.material.opacity = 1;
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

  // ---------- 光の玉(着弾の光・照明が割れた光・大きな崩れの光)。Points 1つ・足して描く ----------
  _initGlow(scene) {
    const n = this.glN = 64, g = new THREE.BufferGeometry();
    this.glPos = new Float32Array(n * 3); this.glCol = new Float32Array(n * 3); this.glBase = new Float32Array(n * 3);
    this.glSize = new Float32Array(n); this.glS0 = new Float32Array(n); this.glGrow = new Float32Array(n); this.glAlpha = new Float32Array(n); this.glLife = new Float32Array(n); this.glMax = new Float32Array(n); this.glNext = 0;
    for (let i = 0; i < n; i++) this.glPos[i * 3 + 1] = -100;
    g.setAttribute('position', new THREE.BufferAttribute(this.glPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.glCol, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.glSize, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.glAlpha, 1).setUsage(THREE.DynamicDrawUsage));
    this.gl = new THREE.Points(g, glowPointMaterial(1.0, true)); this.gl.frustumCulled = false; this.gl.renderOrder = 5; scene.add(this.gl);
  },
  // p の所に 光の玉。size = 直径(m)、life = 秒、opt { grow(大きくなる割合), toCam(カメラへ寄せる m) }
  glow(p, color, size, life, opt) {
    if (!this.gl) return;
    opt = opt || {};
    if (size >= 1.0) return this._bigGlow(p, color, size, life, opt);
    const i = this.glNext, i3 = i * 3; this.glNext = (this.glNext + 1) % this.glN;
    _v.copy(p);
    const tc = opt.toCam != null ? opt.toCam : 0.25;
    if (tc) { _fp.subVectors(Engine.camera.position, p); const L = _fp.length(); if (L > 0.01) _v.addScaledVector(_fp, Math.min(tc, L * 0.5) / L); }   // 表面に めりこまないよう カメラへ 少し寄せる
    this.glPos[i3] = _v.x; this.glPos[i3 + 1] = _v.y; this.glPos[i3 + 2] = _v.z;
    _c.set(color); const k = opt.power || 1;
    this.glBase[i3] = _c.r * k; this.glBase[i3 + 1] = _c.g * k; this.glBase[i3 + 2] = _c.b * k;
    this.glS0[i] = size; this.glGrow[i] = opt.grow != null ? opt.grow : 0.6; this.glLife[i] = this.glMax[i] = life;
    this._glAny = true;
  },
  // 大きい光: 板(Sprite)を 6枚 使い回す。描くのは 出ている間だけ
  _bigGlow(p, color, size, life, opt) {
    if (!this.bigGlow) {
      const tex = texture('fx:bigglow', 128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,0.75)'); g.addColorStop(0.4, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
      this.bigGlow = [];
      for (let k = 0; k < 6; k++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.visible = false; sp.renderOrder = 5; sp.frustumCulled = false; this.scene.add(sp); this.bigGlow.push({ s: sp, t: 0, max: 1, size: 1, grow: 0.6, c: new THREE.Color(), k: 1 }); }
      this.bgNext = 0;
    }
    const b = this.bigGlow.find((x) => x.t <= 0) || this.bigGlow[this.bgNext]; this.bgNext = (this.bgNext + 1) % this.bigGlow.length;
    _v.copy(p);
    const tc = opt.toCam != null ? opt.toCam : 0.25;
    if (tc) { _fp.subVectors(Engine.camera.position, p); const L = _fp.length(); if (L > 0.01) _v.addScaledVector(_fp, Math.min(tc, L * 0.5) / L); }
    b.s.position.copy(_v); b.c.set(color); b.k = opt.power || 1; b.size = size; b.grow = opt.grow != null ? opt.grow : 0.6; b.t = b.max = life; b.s.visible = true;
    this._stepBig(0);
  },
  _stepBig(dt) {
    if (!this.bigGlow) return;
    for (const b of this.bigGlow) {
      if (b.t <= 0) continue;
      b.t -= dt; if (b.t <= 0) { b.s.visible = false; continue; }
      const r = b.t / b.max, k = 1 - r;
      b.s.scale.setScalar(b.size * (0.55 + b.grow * Math.sqrt(k) + 0.45 * (k < 0.15 ? k / 0.15 : 1)));
      b.s.material.color.copy(b.c).multiplyScalar(b.k * r * r);
    }
  },
  // ---------- 紙ふぶき(クリアの瞬間)。うすい色の板を 1つの InstancedMesh で ----------
  confetti(p, n, spread) {
    if (!this.conf) {
      const N = 300, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.05), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), N);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 4; m.setColorAt(0, _c.set(0xffffff));
      const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) m.setMatrixAt(i, z);
      this.scene.add(m);
      this.conf = { m, N, next: 0, p: new Float32Array(N * 3), v: new Float32Array(N * 3), r: new Float32Array(N * 3), w: new Float32Array(N * 3), life: new Float32Array(N), ph: new Float32Array(N), any: false, q: new THREE.Quaternion(), e: new THREE.Euler(), mm: new THREE.Matrix4(), one: new THREE.Vector3(1, 1, 1) };
    }
    const C = this.conf, cols = [0xff4d6d, 0xffd23a, 0x3ad8ff, 0x7dff6a, 0xff8ae0, 0xffffff, 0xff9f43, 0xa070ff];
    spread = spread || 1;
    for (let k = 0; k < n; k++) {
      const i = C.next; C.next = (C.next + 1) % C.N;
      const j = i * 3, a = Math.random() * 6.283, sp = (1.2 + Math.random() * 2.6) * spread;
      C.p[j] = p.x; C.p[j + 1] = p.y; C.p[j + 2] = p.z;
      C.v[j] = Math.cos(a) * sp; C.v[j + 1] = 1.5 + Math.random() * 3; C.v[j + 2] = Math.sin(a) * sp;
      C.r[j] = Math.random() * 6; C.r[j + 1] = Math.random() * 6; C.r[j + 2] = Math.random() * 6;
      C.w[j] = (Math.random() - 0.5) * 16; C.w[j + 1] = (Math.random() - 0.5) * 10; C.w[j + 2] = (Math.random() - 0.5) * 16;
      C.life[i] = 2.6 + Math.random() * 1.4; C.ph[i] = Math.random() * 6.283;
      C.m.setColorAt(i, _c.set(cols[(Math.random() * cols.length) | 0]));
    }
    C.m.instanceColor.needsUpdate = true; C.any = true;
  },
  _stepConf(dt) {
    const C = this.conf; if (!C || !C.any) return;
    let any = false; const drag = Math.max(0, 1 - 2.2 * dt);
    for (let i = 0; i < C.N; i++) {
      const j = i * 3;
      if (C.life[i] <= 0) { if (C.life[i] > -1) { C.life[i] = -1; C.mm.makeScale(0, 0, 0); C.m.setMatrixAt(i, C.mm); } continue; }
      any = true; C.life[i] -= dt; C.ph[i] += dt * 5;
      C.v[j] *= drag; C.v[j + 2] *= drag; C.v[j + 1] = C.v[j + 1] * drag - 3.2 * dt;   // ひらひら ゆっくり 落ちる
      C.p[j] += (C.v[j] + Math.sin(C.ph[i]) * 0.35) * dt; C.p[j + 1] += C.v[j + 1] * dt; C.p[j + 2] += (C.v[j + 2] + Math.cos(C.ph[i] * 0.8) * 0.35) * dt;
      if (C.p[j + 1] < 0.02) { C.p[j + 1] = 0.02; C.v[j + 1] = 0; C.w[j] *= 0.9; C.w[j + 1] *= 0.9; C.w[j + 2] *= 0.9; }
      C.r[j] += C.w[j] * dt; C.r[j + 1] += C.w[j + 1] * dt; C.r[j + 2] += C.w[j + 2] * dt;
      const sc = Math.min(1, C.life[i] / 0.4);
      C.q.setFromEuler(C.e.set(C.r[j], C.r[j + 1], C.r[j + 2]));
      C.mm.compose(_v.set(C.p[j], C.p[j + 1], C.p[j + 2]), C.q, _fp.set(sc, sc, sc)); C.m.setMatrixAt(i, C.mm);
    }
    C.m.instanceMatrix.needsUpdate = true; C.any = any;
  },
  _stepGlow(dt) {
    this._stepBig(dt); this._stepConf(dt);
    if (!this._glAny) return;
    let any = false;
    for (let i = 0; i < this.glN; i++) {
      if (this.glLife[i] <= 0) continue;
      any = true; this.glLife[i] -= dt;
      const i3 = i * 3;
      if (this.glLife[i] <= 0) { this.glAlpha[i] = 0; this.glPos[i3 + 1] = -100; continue; }
      const r = this.glLife[i] / this.glMax[i], k = 1 - r;
      this.glSize[i] = this.glS0[i] * (0.55 + this.glGrow[i] * Math.sqrt(k) + 0.45 * (k < 0.15 ? k / 0.15 : 1));
      this.glAlpha[i] = r * r;
      this.glCol[i3] = this.glBase[i3]; this.glCol[i3 + 1] = this.glBase[i3 + 1]; this.glCol[i3 + 2] = this.glBase[i3 + 2];
    }
    const a = this.gl.geometry.attributes; a.position.needsUpdate = true; a.color.needsUpdate = true; a.aSize.needsUpdate = true; a.aAlpha.needsUpdate = true;
    this._glAny = any;
  },
  // 床を走る 衝撃の輪(大きな崩れ)。p = 中心(床の高さに おろす)、r = 広がる半径(m)
  wave(p, r, color, life, a) {
    if (!this.waves) return;
    const w = this.waves[0].t <= 0 ? this.waves[0] : this.waves[1].t <= 0 ? this.waves[1] : (this.waves[0].t < this.waves[1].t ? this.waves[0] : this.waves[1]);
    w.m.position.set(p.x, 0.04, p.z); w.r = r || 5; w.t = w.max = life || 0.6; w.a = a != null ? a : 0.8;
    w.m.material.color.set(color || 0xffd9a0); w.m.scale.setScalar(0.6); w.m.material.opacity = w.a; w.m.visible = true;
  },
  // ---------- 照明・ネオンの まわりの 光の にじみ(ハロー)。Points 1つ ----------
  // list = [{ x, y, z, s(直径 m), r, g, b, a(濃さ) }]。面を 作るたびに 作りなおす
  setHalos(list) {
    if (this.halo) { this.scene.remove(this.halo); this.halo.geometry.dispose(); this.halo = null; }
    this.haloList = list || [];
    const n = this.haloList.length; if (!n) return;
    const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3), S = new Float32Array(n), A = new Float32Array(n);
    this.haloList.forEach((h, i) => { P[i * 3] = h.x; P[i * 3 + 1] = h.y; P[i * 3 + 2] = h.z; C[i * 3] = h.r; C[i * 3 + 1] = h.g; C[i * 3 + 2] = h.b; S[i] = h.s; A[i] = h.a; });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(S, 1));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(A, 1).setUsage(THREE.DynamicDrawUsage));
    this.halo = new THREE.Points(g, glowPointMaterial(1.0, true)); this.halo.frustumCulled = false; this.halo.renderOrder = 3; this.scene.add(this.halo);
    this._sF = -1;   // 大きさを 計算しなおす
  },
  // k 番目の ハローの 濃さ(0 = 消える)
  haloAlpha(k, a) { if (!this.halo) return; const A = this.halo.geometry.attributes.aAlpha; if (Math.abs(A.array[k] - a) < 0.005) return; A.array[k] = a; A.needsUpdate = true; },

  // 点の大きさ(画面の高さ・視野・画面の細かさ)
  _setScale() {
    const fov = Engine.camera.fov, h = Engine.h, dpr = Engine.renderer ? Engine.renderer.getPixelRatio() : 1;
    if (fov === this._sF && h === this._sH && dpr === this._sD) return;
    this._sF = fov; this._sH = h; this._sD = dpr;
    const v = h / (2 * Math.tan(fov * Math.PI / 360)) * dpr;
    if (this.pts) this.pts.material.uniforms.uScale.value = v;
    if (this.gl) this.gl.material.uniforms.uScale.value = v;
    if (this.halo) this.halo.material.uniforms.uScale.value = v;
  },

  // 画面の閃光(白・0.1秒)
  flash(k) { if (!this.flashEl) return; this.flashT = 0.1; this.flashEl.style.opacity = Math.min(0.85, k || 0.6); },

  update(dt, realDt) {
    this._setScale();
    // 火花(丸い光の粒 + 光の筋)
    if (this._pAny) {
      const n = this.pN, G = 9.8, drag = Math.max(0, 1 - 1.6 * dt), SP = this.sPos, SC = this.sCol, ST = this.pStreak, cp = Engine.camera.position;
      let any = false;
      for (let i = 0; i < n; i++) {
        if (this.pLife[i] <= 0) continue;
        any = true;
        const i3 = i * 3, j = i * 12;
        this.pLife[i] -= dt;
        if (this.pLife[i] <= 0) { this.pPos[i3 + 1] = -100; this.pAlpha[i] = 0; SP[j + 1] = SP[j + 4] = SP[j + 7] = SP[j + 10] = -100; continue; }
        this.pVel[i3] *= drag; this.pVel[i3 + 2] *= drag;
        this.pVel[i3 + 1] -= G * this.pGrav[i] * dt;
        this.pPos[i3] += this.pVel[i3] * dt; this.pPos[i3 + 1] += this.pVel[i3 + 1] * dt; this.pPos[i3 + 2] += this.pVel[i3 + 2] * dt;
        if (this.pPos[i3 + 1] < 0.01) { this.pPos[i3 + 1] = 0.01; this.pVel[i3 + 1] *= -0.35; this.pVel[i3] *= 0.7; this.pVel[i3 + 2] *= 0.7; }
        const r = this.pLife[i] / this.pMax[i];
        let b = r > 0.7 ? 1.6 : 0.5 + r * 1.55;   // はじめは 白っぽく 強く → 色が こく なって 消える
        if (this.pTw[i] && Math.random() < 0.4) b *= 0.2;   // きらきら(ガラス)
        const hot = r > 0.75 ? (r - 0.75) * 2.4 : 0;
        this.pCol[i3] = this.pBase[i3] * b + hot; this.pCol[i3 + 1] = this.pBase[i3 + 1] * b + hot; this.pCol[i3 + 2] = this.pBase[i3 + 2] * b + hot * 0.8;
        this.pAlpha[i] = Math.min(1, r * 2.5);
        // 筋: 速さ × 秒(長すぎない)
        const sk = ST ? ST[i] : 0.03, vx = this.pVel[i3] * sk, vy = this.pVel[i3 + 1] * sk, vz = this.pVel[i3 + 2] * sk;
        const hx = this.pPos[i3], hy = this.pPos[i3 + 1], hz = this.pPos[i3 + 2], tx = hx - vx, ty = Math.max(0.01, hy - vy), tz = hz - vz;
        // 帯の 横むき = 筋の向き × カメラへの向き
        const ex = cp.x - hx, ey = cp.y - hy, ez = cp.z - hz, dx = hx - tx, dy = hy - ty, dz = hz - tz;
        let sx = dy * ez - dz * ey, sy = dz * ex - dx * ez, sz = dx * ey - dy * ex; const sl = Math.hypot(sx, sy, sz);
        const w = this.pSize[i] * 0.32 * Math.min(1, r * 2);   // 帯の 半分の太さ(m)
        if (sl > 1e-6) { const k = w / sl; sx *= k; sy *= k; sz *= k; } else { sx = w; sy = 0; sz = 0; }
        SP[j] = hx + sx; SP[j + 1] = hy + sy; SP[j + 2] = hz + sz; SP[j + 3] = hx - sx; SP[j + 4] = hy - sy; SP[j + 5] = hz - sz;
        SP[j + 6] = tx + sx * 0.15; SP[j + 7] = ty + sy * 0.15; SP[j + 8] = tz + sz * 0.15; SP[j + 9] = tx - sx * 0.15; SP[j + 10] = ty - sy * 0.15; SP[j + 11] = tz - sz * 0.15;
        const sb = Math.min(1, r * 1.6) * 0.9, cr = this.pCol[i3] * sb, cg = this.pCol[i3 + 1] * sb, cb = this.pCol[i3 + 2] * sb;
        SC[j] = SC[j + 3] = cr; SC[j + 1] = SC[j + 4] = cg; SC[j + 2] = SC[j + 5] = cb; for (let q = 6; q < 12; q++) SC[j + q] = 0;
      }
      const ga = this.pts.geometry.attributes, sa = this.streak.geometry.attributes;
      ga.position.needsUpdate = true; ga.color.needsUpdate = true; ga.aSize.needsUpdate = true; ga.aAlpha.needsUpdate = true;
      sa.position.needsUpdate = true; sa.color.needsUpdate = true;
      this._pAny = any;
    }
    this._stepGlow(dt);
    if (this.waves) for (const w of this.waves) {
      if (w.t <= 0) continue;
      w.t -= dt; if (w.t <= 0) { w.m.visible = false; continue; }
      const k = 1 - w.t / w.max, e = 1 - (1 - k) * (1 - k) * (1 - k);
      w.m.scale.setScalar(0.6 + w.r * 2 * e); w.m.material.opacity = (1 - k) * (1 - k) * w.a;
    }
    for (const t of this.tracers) if (t.t > 0) { t.t -= realDt; if (t.t <= 0) { t.m.visible = false; continue; } const k = t.t / t.max; t.m.material.opacity = k; t.m.scale.x = t.m.scale.y = 0.004 + 0.012 * k; }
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
