// ほこり・粉の雲(v2)。やわらかい丸い粒を Points 1つで描く(大きさ・濃さ・色は粒ごと)。
//   壊れた所から ふわっと広がり、ゆっくり上がって消える。大きな崩れでは部屋がかすむ。
import * as THREE from '../../vendor/three/build/three.module.js';

const _white = new THREE.Color(1, 1, 1);
export const Dust = {
  pts: null, N: 0, next: 0, pos: null, vel: null, size: null, grow: null, alpha: null, a0: null, life: null, max: null, col: null,

  init(scene, n) {
    this.N = n;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    this.size = new Float32Array(n); this.grow = new Float32Array(n); this.alpha = new Float32Array(n); this.a0 = new Float32Array(n);
    this.life = new Float32Array(n); this.max = new Float32Array(n); this.seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { this.pos[i * 3 + 1] = -50; this.seed[i] = Math.random(); }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSeed', new THREE.BufferAttribute(this.seed, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 }, uLight: { value: 1 } },
      vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aAlpha; attribute float aSeed;
        uniform float uScale; varying vec3 vC; varying float vA; varying float vS;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv;
          gl_PointSize = min(512.0, aSize * uScale / max(0.1, -mv.z)); vC = aColor; vA = aAlpha; vS = aSeed; }`,
      fragmentShader: `uniform float uLight; varying vec3 vC; varying float vA; varying float vS;
        void main(){ vec2 p = gl_PointCoord - 0.5; float r = length(p) * 2.0; if (r > 1.0) discard;
          float a = (1.0 - r * r); a *= a;
          float n = sin((p.x + vS) * 13.0) * sin((p.y - vS) * 11.0) * 0.18 + 0.82;   // むらのある雲
          gl_FragColor = vec4(vC * uLight, vA * a * n); }`,
      transparent: true, depthWrite: false,
    });
    this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = 2;
    scene.add(this.pts);
  },
  setScale(h, fovDeg) { this.pts.material.uniforms.uScale.value = h / (2 * Math.tan(fovDeg * Math.PI / 360)) * (window.devicePixelRatio > 1 ? Math.min(2, window.devicePixelRatio) : 1); },
  setLight(k) { this.pts.material.uniforms.uLight.value = this.style && this.style.lift ? Math.max(k, 0.8) : k; },   // 明るい煙の面は 照明が こわれても 黒くしない
  clear() { for (let i = 0; i < this.N; i++) { this.life[i] = 0; this.alpha[i] = 0; this.pos[i * 3 + 1] = -50; } this._dirty = true; },

  // 雲を出す。p = 中心、n = 粒の数、opt { size, spread, color, alpha, life, up, dir(Vector3), speed }
  puff(p, n, opt) {
    opt = opt || {};
    const c = new THREE.Color(opt.color != null ? opt.color : 0xb8b2a8);
    const S = this.style;   // 面ごとの 煙の見え方 { lift: 白に近づける割合, alpha: 濃さの倍率 }(明るい部屋で 黒い煙に 見えないように)
    if (S && S.lift) c.lerp(_white, S.lift);
    const sz = opt.size || 0.5, sp = opt.spread || 0.25, life = opt.life || 2.2, up = opt.up != null ? opt.up : 0.35, spd = opt.speed || 0.8;
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % this.N; const i3 = i * 3;
      this.pos[i3] = p.x + (Math.random() - 0.5) * sp; this.pos[i3 + 1] = p.y + (Math.random() - 0.5) * sp; this.pos[i3 + 2] = p.z + (Math.random() - 0.5) * sp;
      const a = Math.random() * 6.283, r = Math.random() * spd;
      this.vel[i3] = Math.cos(a) * r; this.vel[i3 + 1] = up * (0.5 + Math.random()); this.vel[i3 + 2] = Math.sin(a) * r;
      if (opt.dir) { this.vel[i3] += opt.dir.x * spd; this.vel[i3 + 1] += opt.dir.y * spd; this.vel[i3 + 2] += opt.dir.z * spd; }
      const v = 0.85 + Math.random() * 0.25;
      this.col[i3] = c.r * v; this.col[i3 + 1] = c.g * v; this.col[i3 + 2] = c.b * v;
      this.size[i] = sz * (0.5 + Math.random() * 0.6); this.grow[i] = sz * (0.6 + Math.random() * 0.8);
      this.a0[i] = (opt.alpha || 0.5) * (0.6 + Math.random() * 0.4) * (S && S.alpha || 1); this.alpha[i] = 0;
      this.life[i] = this.max[i] = life * (0.6 + Math.random() * 0.7);
    }
    this._dirty = true;
  },

  update(dt) {
    if (!this._dirty) return;
    let any = false;
    const drag = Math.max(0, 1 - 2.2 * dt);
    for (let i = 0; i < this.N; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      const i3 = i * 3;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.alpha[i] = 0; this.pos[i3 + 1] = -50; continue; }
      this.vel[i3] *= drag; this.vel[i3 + 2] *= drag; this.vel[i3 + 1] = this.vel[i3 + 1] * drag + 0.05 * dt;
      this.pos[i3] += this.vel[i3] * dt; this.pos[i3 + 1] += this.vel[i3 + 1] * dt; this.pos[i3 + 2] += this.vel[i3 + 2] * dt;
      if (this.pos[i3 + 1] < 0.05) this.pos[i3 + 1] = 0.05;
      this.size[i] += this.grow[i] * dt * 0.6;
      const k = 1 - this.life[i] / this.max[i];
      this.alpha[i] = this.a0[i] * Math.min(1, k * 8) * (1 - k) * (1 - k);
    }
    const g = this.pts.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aSize.needsUpdate = true; g.attributes.aAlpha.needsUpdate = true; g.attributes.aColor.needsUpdate = true;
    this._dirty = any;
  },
};
