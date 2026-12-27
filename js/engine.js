// 3D の土台: renderer・scene・camera・光(数は固定)・画面ゆれ・ヒットストップ・スロー・画質(自動で下げる)。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG, QUALITY, hashValue } from './config.js';
import { Records } from './records.js';

const DEG = Math.PI / 180;

export const Engine = {
  renderer: null, scene: null, camera: null,
  hemi: null, sun: null, points: [],          // point light は固定 3(0 = 銃口・1,2 = ステージの雰囲気)
  quality: 'high', prof: QUALITY.high, autoQ: true,
  timeScale: 1, hitStopT: 0, slowT: 0, slowCool: 0,
  shakeAmt: 0, shakeWeak: false,
  kickX: 0, kickY: 0, kickT: 0, fovKick: 0,
  basePos: new THREE.Vector3(0, 1.5, 0), baseLook: new THREE.Vector3(0, 1.3, -8), baseFov: 72,
  s: 1, w: 390, h: 780,
  fps: 60, ms: 0, _ms: [], _qT: 0, _qPhase: 0,
  _v: new THREE.Vector3(), _q: new THREE.Quaternion(), _e: new THREE.Euler(),
  renderMode: 'play',   // 'play' = 毎コマ / 'menu' = 30fps / 'pause' = 10fps
  _renderAcc: 0,
  hemiBase: 1, hemiPower: 1, ambientColor: new THREE.Color(),

  // 3D が作れないと false を返す(main が代わりの画面へ)
  init(container) {
    const q = hashValue('q');
    const saved = Records.quality();
    if (q && QUALITY[q]) { this.quality = q; this.autoQ = false; }
    else if (saved !== 'auto' && QUALITY[saved]) { this.quality = saved; this.autoQ = false; }
    else { this.quality = isMobile() ? 'mid' : 'high'; this.autoQ = true; }
    this.prof = QUALITY[this.quality];
    let r;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl') || probe.getContext('experimental-webgl');
      if (!gl) return false;
      if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) return false;
      r = new THREE.WebGLRenderer({ antialias: !!this.prof.antialias, powerPreference: 'high-performance', stencil: false, alpha: false });
    } catch (e) { console.warn('WebGL なし', e); return false; }
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.shadowMap.enabled = false;
    r.domElement.id = 'game';
    container.appendChild(r.domElement);
    this.renderer = r;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a12);
    this.scene = scene;
    this.camera = new THREE.PerspectiveCamera(66, 0.5, 0.05, 80);
    scene.add(this.camera);

    this.hemi = new THREE.HemisphereLight(0xdfe8ff, 0x3a3a44, 1.0);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 0.8);
    this.sun.position.set(3, 10, 5);
    scene.add(this.sun, this.sun.target);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.PointLight(0xffffff, 0, 12, 2);
      scene.add(p); this.points.push(p);
    }
    addEventListener('resize', () => this.resize());
    this.resize();
    return true;
  },

  resize() {
    const w = innerWidth, h = innerHeight;
    this.w = w; this.h = h;
    this.s = Math.min(w / CONFIG.W, h / CONFIG.H);
    document.documentElement.style.setProperty('--s', this.s.toFixed(4));
    if (!this.renderer) return;
    const dpr = Math.min(window.devicePixelRatio || 1, this.prof.pixelRatio);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = w + 'px';
    this.renderer.domElement.style.height = h + 'px';
    this.camera.aspect = w / h;
    this.baseFov = this._fitFov(this.stageFov || this.baseFov);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  },
  // 縦長の画面でも 横幅が足りるように、縦の視野を広げる(横の視野の半分の tan を CONFIG.MIN_HALF_TAN 以上に)。
  //   前は 縦66° のままで、スマホ(390×780)では 7m 先の左右 ±2.3m しか映らず、両わきの物が撃てなかった
  _fitFov(fov) {
    const a = this.camera.aspect || 0.5, need = CONFIG.MIN_HALF_TAN || 0;
    const v = 2 * Math.atan(need / a) * 180 / Math.PI;
    return Math.min(85, Math.max(fov, v));
  },

  setCamera(cam) {
    const c = cam || CONFIG.CAMERA;
    this.basePos.fromArray(c.pos || CONFIG.CAMERA.pos);
    this.baseLook.fromArray(c.look || CONFIG.CAMERA.look);
    this.stageFov = c.fov || CONFIG.CAMERA.fov;
    this.baseFov = this._fitFov(this.stageFov);
    this.camera.position.copy(this.basePos);
    this.camera.lookAt(this.baseLook);
    this.camera.fov = this.baseFov; this.camera.updateProjectionMatrix();
  },

  setLight(l) {
    l = l || {};
    this.hemi.color.set(l.sky || '#dfe8ff');
    this.hemi.groundColor.set(l.ground || '#3a3a44');
    this.hemiBase = l.skyPower != null ? l.skyPower : 1.0;
    this.hemiPower = 1;
    this.hemi.intensity = this.hemiBase;
    this.sun.color.set(l.sunColor || '#ffffff');
    this.sun.intensity = l.sunPower != null ? l.sunPower : 0.8;
    const d = l.sun || [0.3, 1, 0.5];
    this.sun.position.set(d[0] * 10, d[1] * 10, d[2] * 10);
    this.scene.background.set(l.bg || '#0b0a12');
    const pts = l.points || [];
    for (let i = 1; i < 3; i++) {
      const p = this.points[i], def = pts[i - 1];
      if (def) { p.position.fromArray(def.pos); p.color.set(def.color || '#ffffff'); p.intensity = def.power || 1; p.distance = def.distance || 10; p.userData.base = p.intensity; p.userData.follows = def.follows || null; }
      else { p.intensity = 0; p.userData.base = 0; p.userData.follows = null; }
    }
  },
  // 部屋の暗さ(0〜1)。照明が減るほど暗く
  setDarkness(k) { this.hemiPower = k; this.hemi.intensity = this.hemiBase * k; this.sun.intensity = (this.sun.userData.base || 0.8) * (0.5 + 0.5 * k); },

  shake(v) { if (this.shakeWeak) v *= CONFIG.SHAKE_WEAK; this.shakeAmt = Math.min(CONFIG.SHAKE_MAX, this.shakeAmt + v); },
  hitStop(sec) { this.hitStopT = Math.max(this.hitStopT, sec); },
  // スロー。6秒に1回まで(force = 最後の1発などの別枠)
  slowMo(sec, scale, force) {
    if (!force && this.slowCool > 0) return false;
    this.slowT = Math.max(this.slowT, sec); this.timeScale = scale; this.slowCool = CONFIG.SLOWMO_COOLDOWN;
    return true;
  },
  // 着弾方向へのカメラの反動(画面の中心からの向き -1〜1)
  // 大事な場面で カメラが ぐっと寄る(視野を せまく)。deg = 何度せまくするか、sec = 長さ。ゆれ「よわい」では 小さく
  zoomPunch(deg, sec) { if (this.shakeWeak) deg *= 0.4; if (deg < (this.zoomAmt || 0) * 0.8 && this.zoomT > 0) return; this.zoomAmt = deg; this.zoomT = this.zoomMax = sec; },
  kick(dx, dy) { this.kickX = dx * CONFIG.CAM_KICK_DEG; this.kickY = dy * CONFIG.CAM_KICK_DEG; this.kickT = 0.1; this.fovKick = CONFIG.FOV_KICK_DEG; },

  // 実時間 dt(秒)→ ゲームの dt。ヒットストップ中は 0
  tick(realDt) {
    if (this.slowCool > 0) this.slowCool -= realDt;
    if (this.hitStopT > 0) { this.hitStopT -= realDt; return 0; }
    if (this.slowT > 0) { this.slowT -= realDt; if (this.slowT <= 0) this.timeScale = 1; }
    return realDt * this.timeScale;
  },

  // カメラのゆれ・反動を毎コマ適用(実時間)
  updateCamera(realDt) {
    const cam = this.camera;
    cam.position.copy(this.basePos);
    cam.lookAt(this.baseLook);
    if (this.shakeAmt > 0.001) {
      const a = this.shakeAmt;
      cam.position.x += (Math.random() - 0.5) * 0.03 * a;
      cam.position.y += (Math.random() - 0.5) * 0.03 * a;
      cam.rotation.z += (Math.random() - 0.5) * 0.6 * DEG * a;
      cam.rotation.x += (Math.random() - 0.5) * 0.4 * DEG * a;
      this.shakeAmt = Math.max(0, this.shakeAmt - realDt * 6 * Math.max(0.5, a));
    }
    if (this.kickT > 0) {
      const k = this.kickT / 0.1;
      cam.rotation.y -= this.kickX * DEG * k;
      cam.rotation.x += this.kickY * DEG * k;
      this.kickT -= realDt;
    }
    let zf = 0;
    if (this.zoomT > 0) {   // 寄る(はじめ 0.12秒で ぐっと → もどる)
      this.zoomT -= realDt; const k = 1 - Math.max(0, this.zoomT) / this.zoomMax;
      zf = -this.zoomAmt * (k < 0.15 ? Math.sin(k / 0.15 * Math.PI / 2) : Math.pow(1 - (k - 0.15) / 0.85, 1.6));
    }
    if (this.fovKick > 0.01 || zf || this.camera.fov !== this.baseFov) {
      this.fovKick = Math.max(0, this.fovKick - realDt * 15);
      cam.fov = this.baseFov + this.fovKick + zf; cam.updateProjectionMatrix();
    }
  },

  // 3D の点 → 画面の CSS px。返り値 {x, y, z}(z > 1 は後ろ)
  project(p, out) {
    const v = this._v.copy(p).project(this.camera);
    out = out || {};
    out.x = (v.x + 1) / 2 * this.w; out.y = (1 - v.y) / 2 * this.h; out.z = v.z;
    return out;
  },

  // 描く?(メニューは 30fps・ポーズは 10fps)
  shouldRender(realDt) {
    if (this.renderMode === 'play') return true;
    this._renderAcc += realDt;
    const gap = this.renderMode === 'pause' ? 0.1 : 1 / 30;
    if (this._renderAcc >= gap) { this._renderAcc = 0; return true; }
    return false;
  },

  render() { this.renderer.render(this.scene, this.camera); },

  // コマ時間を記録して、重ければ画質を1段下げる(プレイ中だけ呼ぶ)。返り値: 下げたら新しい画質
  measure(ms, realDt) {
    this._ms.push(ms); if (this._ms.length > 120) this._ms.shift();
    this.ms = ms;
    if (!this.autoQ) return null;
    this._qT += realDt;
    const need = this._qPhase === 0 ? CONFIG.AUTO_Q_MEASURE_SEC : CONFIG.AUTO_Q_RECHECK_SEC;
    if (this._qT < need) return null;
    this._qT = 0;
    const avg = this._ms.reduce((a, b) => a + b, 0) / Math.max(1, this._ms.length);
    this._ms.length = 0;
    const lim = this._qPhase === 0 ? CONFIG.AUTO_Q_DOWN_MS : CONFIG.AUTO_Q_RECHECK_MS;
    this._qPhase = 1;
    if (avg > lim) {
      const next = this.quality === 'high' ? 'mid' : this.quality === 'mid' ? 'low' : null;
      if (next) { this.setQuality(next); Records.setQuality(next); return next; }
    }
    return null;
  },
  setQuality(q) {
    this.quality = q; this.prof = QUALITY[q];
    this.resize();
  },
  resetMeasure() { this._ms.length = 0; this._qT = 0; this._qPhase = 0; },
};

export function isMobile() { return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1; }
