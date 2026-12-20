// 見た目の土台(v2): 材質(つや・ざらつき・汚れ)・映りこみ(環境マップ)・面取りした箱・外の夜景。
//   かたまりは「世界の座標で模様を貼る」(三方向から貼る)ので、壁は続いた1枚に見え、割れた面にも同じ模様が出る。
import * as THREE from '../../vendor/three/build/three.module.js';

// ---------- つなぎ目のない模様(白黒)を作る ----------
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function vnoise(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(((xi % per) + per) % per, ((yi % per) + per) % per, s), b = hash((((xi + 1) % per) + per) % per, ((yi % per) + per) % per, s);
  const c = hash(((xi % per) + per) % per, (((yi + 1) % per) + per) % per, s), d = hash((((xi + 1) % per) + per) % per, (((yi + 1) % per) + per) % per, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, per, oct, s) { let f = 0, amp = 0.5, p = per, sx = x, sy = y; for (let o = 0; o < oct; o++) { f += amp * vnoise(sx, sy, p, s + o); sx *= 2; sy *= 2; p *= 2; amp *= 0.5; } return f; }

const _tex = {};
// kind: concrete / plaster / wood / metal / plastic / carpet
export function patternTexture(kind) {
  if (_tex[kind]) return _tex[kind];
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d'), img = c.createImageData(N, N), d = img.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    let g = 1, r2 = 0.5;   // g = 明るさ(色にかける)、r2 = ざらつきの強さ(緑に入れる)
    if (kind === 'concrete') {
      const n = fbm(u * 8, v * 8, 8, 5, 1), sp = hash(x, y, 9);
      g = 0.78 + n * 0.3 - (sp > 0.985 ? 0.25 : 0) - Math.max(0, fbm(u * 3, v * 3, 3, 3, 4) - 0.62) * 0.9;   // しみ
      r2 = 0.6 + n * 0.4;
    } else if (kind === 'plaster') {
      const n = fbm(u * 6, v * 6, 6, 4, 2);
      g = 0.9 + n * 0.12 - Math.max(0, fbm(u * 2, v * 2, 2, 3, 7) - 0.6) * 0.5; r2 = 0.7 + n * 0.3;
    } else if (kind === 'wood') {
      const w = fbm(u * 2, v * 24, 2, 4, 3), ring = Math.sin((u * 18 + w * 6) * Math.PI) * 0.5 + 0.5;
      g = 0.72 + ring * 0.18 + fbm(u * 16, v * 64, 16, 2, 5) * 0.12; r2 = 0.4 + ring * 0.3;
    } else if (kind === 'metal') {
      const st = fbm(u * 1, v * 96, 1, 3, 6), sm = fbm(u * 4, v * 4, 4, 4, 8);
      g = 0.82 + st * 0.12 + sm * 0.08 - Math.max(0, sm - 0.62) * 0.6; r2 = 0.3 + sm * 0.7;   // 細い筋+くもり
    } else if (kind === 'plastic') {
      const n = fbm(u * 10, v * 10, 10, 4, 11);
      g = 0.9 + n * 0.1 - Math.max(0, fbm(u * 3, v * 3, 3, 3, 12) - 0.66) * 0.5; r2 = 0.5 + n * 0.5;
    } else if (kind === 'carpet') {
      const n = hash(x, y, 13), m = fbm(u * 8, v * 8, 8, 3, 14), stripe = (Math.floor(u * 64) % 2) * 0.04;
      g = 0.72 + n * 0.2 + m * 0.12 + stripe - Math.max(0, fbm(u * 2, v * 2, 2, 3, 15) - 0.58) * 0.6; r2 = 0.95;
    }
    const i = (y * N + x) * 4, G = Math.max(0, Math.min(255, g * 255));
    d[i] = G; d[i + 1] = Math.max(0, Math.min(255, r2 * 255)); d[i + 2] = G; d[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
  return (_tex[kind] = t);
}

// ---------- 三方向から貼る材質 ----------
// opt { kind, scale(1m に何回), rough, metal, env, grime(床ぎわの汚れ 0〜1) }
export function triplanarMaterial(opt) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: opt.rough, metalness: opt.metal || 0, envMapIntensity: opt.env != null ? opt.env : 0.8 });
  const map = patternTexture(opt.kind);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tpMap = { value: map };
    sh.uniforms.tpScale = { value: opt.scale || 1 };
    sh.uniforms.tpGrime = { value: opt.grime != null ? opt.grime : 0.3 };
    sh.vertexShader = 'varying vec3 vTpPos;\nvarying vec3 vTpN;\n' + sh.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 tpW = vec4(transformed, 1.0);
      vec3 tpN = objectNormal;
      #ifdef USE_INSTANCING
        tpW = instanceMatrix * tpW; tpN = mat3(instanceMatrix) * tpN;
      #endif
      tpW = modelMatrix * tpW;
      vTpPos = tpW.xyz; vTpN = normalize(mat3(modelMatrix) * tpN);`);
    sh.fragmentShader = 'uniform sampler2D tpMap;\nuniform float tpScale;\nuniform float tpGrime;\nvarying vec3 vTpPos;\nvarying vec3 vTpN;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
        vec3 tw = abs(normalize(vTpN)); tw = pow(tw, vec3(4.0)); tw /= (tw.x + tw.y + tw.z);
        vec3 tp = vTpPos * tpScale;
        vec3 tc = texture2D(tpMap, tp.zy).rgb * tw.x + texture2D(tpMap, tp.xz).rgb * tw.y + texture2D(tpMap, tp.xy).rgb * tw.z;
        diffuseColor.rgb *= tc.r;
        float tpLow = 1.0 - tpGrime * (1.0 - smoothstep(0.0, 0.55, vTpPos.y));   // 床ぎわは汚れて暗い
        float tpHigh = 1.0 - 0.18 * smoothstep(2.9, 3.5, vTpPos.y);             // 天井ぎわも少し暗い(かげ)
        diffuseColor.rgb *= tpLow * tpHigh;
        float tpR = tc.g;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness * (0.55 + 0.9 * tpR), 0.04, 1.0);');
  };
  m.customProgramCacheKey = () => 'tp-' + opt.kind + '-' + (opt.scale || 1) + '-' + (opt.grime != null ? opt.grime : 0.3);
  return m;
}

// ---------- 面取りした箱(1×1×1・44 三角形)。角が斜めに落ちているので光がのり、「おもちゃ感」が減る ----------
export function bevelBox(b) {
  const L = 0.5 - b, pos = [], nor = [];
  const tri = (A, B, C, n) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const t = B; B = C; C = t; }
    for (const P of [A, B, C]) { pos.push(P[0], P[1], P[2]); nor.push(n[0], n[1], n[2]); }
  };
  const quad = (A, B, C, D, n) => { tri(A, B, C, n); tri(A, C, D, n); };
  const V = (a, va, b2, vb, c, vc) => { const p = [0, 0, 0]; p[a] = va; p[b2] = vb; p[c] = vc; return p; };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {   // 面
    const b2 = (a + 1) % 3, c = (a + 2) % 3, n = [0, 0, 0]; n[a] = s;
    quad(V(a, s * 0.5, b2, -L, c, -L), V(a, s * 0.5, b2, L, c, -L), V(a, s * 0.5, b2, L, c, L), V(a, s * 0.5, b2, -L, c, L), n);
  }
  for (let a = 0; a < 3; a++) { const b2 = (a + 1) % 3, c = (a + 2) % 3;   // 辺(軸 c にそって)
    for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) {
      const n = [0, 0, 0]; n[a] = s1 * Math.SQRT1_2; n[b2] = s2 * Math.SQRT1_2;
      quad(V(a, s1 * 0.5, b2, s2 * L, c, -L), V(a, s1 * 0.5, b2, s2 * L, c, L), V(a, s1 * L, b2, s2 * 0.5, c, L), V(a, s1 * L, b2, s2 * 0.5, c, -L), n);
    } }
  const k = 1 / Math.sqrt(3);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1])   // 角
    tri([sx * 0.5, sy * L, sz * L], [sx * L, sy * 0.5, sz * L], [sx * L, sy * L, sz * 0.5], [sx * k, sy * k, sz * k]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  // 三方向から貼る模様なので uv はいらないが、three の都合で入れておく
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
}

// ---------- 映りこみ(部屋を写した環境マップ) ----------
export function makeEnvironment(renderer) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x3a3c42, side: THREE.BackSide }));
  room.scale.set(16, 6, 20); room.position.y = 2.5; s.add(room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), new THREE.MeshBasicMaterial({ color: 0x24262b })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.45; s.add(floor);
  const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.6) });
  for (let i = 0; i < 4; i++) for (const x of [-2.5, 2.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.5), lampM); l.position.set(x, 5.3, -7 + i * 4.6); s.add(l); }
  const winM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.35, 0.6) });
  const w1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), winM); w1.position.set(0, 2.6, -9.9); s.add(w1);
  const w2 = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.4), winM); w2.position.set(-7.9, 2.6, 0); w2.rotation.y = Math.PI / 2; s.add(w2);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.035);
  pm.dispose();
  return rt.texture;
}

// ---------- 外の夜景(壁に穴があくと見える。壊れない) ----------
// kind: 'night'(夜の町)・'dusk'(夕方の町)・'day'(昼の町)・'dark'(窓の外は暗いだけ)
const SKY = {
  night: [['#05070f', 0], ['#0e1630', 0.55], ['#2a2340', 0.75], ['#0a0a12', 1]],
  dusk:  [['#1b1d3a', 0], ['#5a3a5e', 0.45], ['#e0825a', 0.72], ['#3a2a2a', 1]],
  day:   [['#5d8fd0', 0], ['#9cc3ea', 0.55], ['#dfe9f2', 0.76], ['#8a8f96', 1]],
  dark:  [['#030305', 0], ['#08080c', 1]],
};
export function makeBackdrop(kind) {
  kind = SKY[kind] ? kind : 'night';
  const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, H); for (const [col, t] of SKY[kind]) g.addColorStop(t, col);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (kind === 'dark') { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 40, 24, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })); m.position.set(0, 8, -6); return m; }
  const lit = kind !== 'day';
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let layer = 0; layer < 3; layer++) {
    let x = 0;
    while (x < W) {
      const w = 20 + rnd() * 60, h = (60 + rnd() * 200) * (1 - layer * 0.25), base = H * (0.78 + layer * 0.04);
      const sh = kind === 'day' ? 150 - layer * 25 : kind === 'dusk' ? 30 + layer * 12 : 12 + layer * 10; c.fillStyle = kind === 'day' ? `rgb(${sh},${sh + 6},${sh + 16})` : `rgb(${sh},${sh + 2},${sh + 10})`; c.fillRect(x, base - h, w, h + 200);
      for (let wy = base - h + 6; wy < base - 4; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 6) {
        if (kind === 'day') { if (rnd() < 0.5) { c.fillStyle = `rgba(200,220,240,${0.35 + rnd() * 0.3})`; c.fillRect(wx, wy, 3, 4); } continue; }
        if (lit && rnd() < (kind === 'dusk' ? 0.18 : 0.32) - layer * 0.08) { const k = 150 + rnd() * 100; c.fillStyle = rnd() < 0.7 ? `rgba(255,${k | 0},${(k * 0.55) | 0},0.9)` : `rgba(${(k * 0.7) | 0},${k | 0},255,0.85)`; c.fillRect(wx, wy, 3, 3); }
      }
      x += w + rnd() * 6;
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 40, 24, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }));
  m.position.set(0, 8, -6);
  // 筒の上に ふた(空のいちばん上の色)。かべが ぜんぶ崩れて 上を見ても 空の切れ目が見えない
  const cap = new THREE.Mesh(new THREE.CircleGeometry(40, 24), new THREE.MeshBasicMaterial({ color: SKY[kind][0][0], side: THREE.DoubleSide, fog: false }));
  cap.rotation.x = Math.PI / 2; cap.position.y = 19.9; m.add(cap);
  return m;
}

// ---------- 接地の影(家具の下のやわらかい影) ----------
let _blob = null;
export function blobTexture() {
  if (_blob) return _blob;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d');
  const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.6, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  _blob = new THREE.CanvasTexture(cv); return _blob;
}
