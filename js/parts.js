// パーツ工場(設計書 7-3): kind の名前 → 形(メッシュ)を作る。ジオメトリ・材質は辞書で共有(毎回 new しない)。
//   新しい部品を足すには、下の PARTS に 1つ書き足すだけ:
//     名前: { size:[幅,高さ,奥行き], mat:'素材', color:'#色', hp:省略可, pts:省略可, build(g, s, c, spec) { g に Mesh を足す。底が y=0・中心が x=z=0 } }
import * as THREE from '../vendor/three/build/three.module.js';

// ---------- ジオメトリ(15種まで) ----------
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cyl16: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cone16: new THREE.CylinderGeometry(0.5, 0.25, 1, 16),     // 上が広い(グラス・花瓶・傘)
  sphere: new THREE.SphereGeometry(0.5, 8, 6),
  plane: new THREE.PlaneGeometry(1, 1),
};
export const Geo = GEO;

// ---------- 材質(色ごとに1つ) ----------
const MAT = new Map();
let glassAlpha = true;
export function material(color, opt) {
  const key = String(color) + (opt ? JSON.stringify(opt) : '');
  let m = MAT.get(key);
  if (m) return m;
  const p = { color: new THREE.Color(color) };
  if (opt && opt.dark) p.color.multiplyScalar(opt.dark);
  if (opt && opt.emissive) { p.emissive = new THREE.Color(opt.emissive); p.emissiveIntensity = opt.emissiveIntensity || 1; }
  m = new THREE.MeshLambertMaterial(p);
  if (opt && opt.flat) m.flatShading = true;
  MAT.set(key, m);
  return m;
}
let GLASS = null, GLASS_OPAQUE = null;
export function glassMaterial(tint) {
  if (!glassAlpha) {
    if (!GLASS_OPAQUE) GLASS_OPAQUE = new THREE.MeshLambertMaterial({ color: 0xbfe0f5, emissive: 0x1a2a33 });
    return GLASS_OPAQUE;
  }
  if (!GLASS) GLASS = new THREE.MeshLambertMaterial({ color: tint || 0xcfe8ff, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, emissive: 0x112233 });
  return GLASS;
}
export function setGlassAlpha(on) { glassAlpha = !!on; }

// ---------- canvas の模様(画像ファイルは使わない) ----------
const TEX = new Map();
export function texture(name, w, h, draw, repeat) {
  const key = name + (repeat ? '@' + repeat.join(',') : '');
  if (TEX.has(key)) return TEX.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 2;
  TEX.set(key, t);
  return t;
}
const SCREEN_MAT = new Map();
export function screenMaterial(kind) {
  if (SCREEN_MAT.has(kind)) return SCREEN_MAT.get(kind);
  const t = texture('screen:' + kind, 128, 96, (c, w, h) => drawScreen(c, w, h, kind));
  const m = new THREE.MeshBasicMaterial({ map: t });
  SCREEN_MAT.set(kind, m);
  return m;
}
function drawScreen(c, w, h, kind) {
  if (kind === 'colorbar') {
    const cols = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f', '#000'];
    cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(i * w / 8, 0, w / 8 + 1, h); });
  } else if (kind === 'noise') {
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = 40 + Math.random() * 200 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(x, y, 2, 2); }
  } else if (kind === 'graph') {
    c.fillStyle = '#10243a'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#2b4a6a'; for (let y = 10; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = '#5ee0ff'; c.lineWidth = 3; c.beginPath();
    for (let x = 0; x <= w; x += 8) { const y = h * 0.7 - Math.abs(Math.sin(x * 0.11)) * h * 0.45 - x * 0.1; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.fillStyle = '#ffe066'; for (let x = 8; x < w; x += 16) c.fillRect(x, h - 8 - (x * 7 % 30), 6, 8 + (x * 7 % 30));
  } else if (kind === 'logo') {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a1f5e'); g.addColorStop(1, '#0d6ea8');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, h / 2, 22, 0, 6.283); c.fill();
    c.fillStyle = '#0d6ea8'; c.beginPath(); c.arc(w / 2, h / 2, 12, 0, 6.283); c.fill();
  } else if (kind === 'scoreboard') {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#ff4040'; for (let i = 0; i < 6; i++) c.fillRect(8 + i * 20, 20, 12, 24);
    c.fillStyle = '#40ff80'; for (let i = 0; i < 6; i++) c.fillRect(8 + i * 20, 56, 12, 24);
  } else {   // spreadsheet
    c.fillStyle = '#f4f6fa'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#217346'; c.fillRect(0, 0, w, 12);
    c.strokeStyle = '#c9ced8'; c.lineWidth = 1;
    for (let y = 12; y < h; y += 10) { c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(w, y + 0.5); c.stroke(); }
    for (let x = 0; x < w; x += 26) { c.beginPath(); c.moveTo(x + 0.5, 12); c.lineTo(x + 0.5, h); c.stroke(); }
    c.fillStyle = '#5a6a7a'; for (let y = 14; y < h - 6; y += 10) for (let x = 3; x < w; x += 26) c.fillRect(x, y + 3, 10 + (x * y % 11), 3);
    c.fillStyle = '#3a7bd5'; c.fillRect(26, 42, 26, 10);
  }
}
export function makeCrateTexture() {
  return texture('crate', 64, 64, (c, w, h) => {
    c.fillStyle = '#c59a62'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9d7444'; for (let y = 0; y < h; y += 16) c.fillRect(0, y, w, 2);
    c.fillStyle = '#8a6238'; c.fillRect(0, 0, 4, h); c.fillRect(w - 4, 0, 4, h);
    c.strokeStyle = '#7a5530'; c.lineWidth = 3; c.beginPath(); c.moveTo(4, 4); c.lineTo(w - 4, h - 4); c.moveTo(w - 4, 4); c.lineTo(4, h - 4); c.stroke();
  });
}
let CRATE_MAT = null;
function crateMaterial() { if (!CRATE_MAT) CRATE_MAT = new THREE.MeshLambertMaterial({ map: makeCrateTexture() }); return CRATE_MAT; }
let MIRROR_MAT = null;
export function mirrorMaterial() {
  if (!MIRROR_MAT) {
    const t = texture('mirror', 64, 128, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#dfe9f3'); g.addColorStop(0.45, '#8fa3b8'); g.addColorStop(0.5, '#f7fbff'); g.addColorStop(0.55, '#8fa3b8'); g.addColorStop(1, '#3f4f60');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    MIRROR_MAT = new THREE.MeshBasicMaterial({ map: t });
  }
  return MIRROR_MAT;
}
// 擬似影(黒い半透明の丸)
export function shadowTexture() {
  return texture('shadow', 64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}

// ---------- 作る道具 ----------
function mesh(g, geo, mat, sx, sy, sz, x, y, z, tag) {
  const m = new THREE.Mesh(GEO[geo] || geo, mat);
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  m.matrixAutoUpdate = true;
  if (tag) m.userData.tag = tag;
  g.add(m);
  return m;
}
const bx = (g, mat, w, h, d, x, y, z, tag) => mesh(g, 'box', mat, w, h, d, x, y, z, tag);
const cy = (g, mat, r, h, x, y, z, seg, tag) => mesh(g, seg === 8 ? 'cyl8' : 'cyl16', mat, r * 2, h, r * 2, x, y, z, tag);
const PASTEL = ['#ffffff', '#bfe3f7', '#ffd4e0', '#d2f0c8', '#fff3c4'];

// ---------- 部品の辞書 ----------
// build(g, s, c, spec): g = Group, s = [w,h,d], c = 色, spec = ステージの指定
export const PARTS = {
  box:      { size: [0.6, 0.6, 0.6], mat: 'wood', color: '#c9a67a', build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0); } },
  crate:    { size: [0.6, 0.6, 0.6], mat: 'wood', color: '#c59a62', build(g, s) { bx(g, crateMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0); } },
  cardboard:{ size: [0.5, 0.4, 0.5], mat: 'soft', color: '#d8b98a', build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0); bx(g, material('#b48a5a'), s[0] * 0.3, 0.01, s[2] * 1.01, 0, s[1] + 0.005, 0); } },
  glassPane:{ size: [1.6, 1.5, 0.04], mat: 'glass', color: '#cfe8ff', pts: 30,
    build(g, s, c, spec) { if (spec.mirror) bx(g, mirrorMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'glass'); else bx(g, glassMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'glass'); } },
  desk:     { size: [1.4, 0.75, 0.7], mat: 'wood', color: '#c9a67a', hp: 4, pts: 60,
    build(g, s, c) {
      const m = material(c), leg = material('#6b6b75');
      bx(g, m, s[0], 0.05, s[2], 0, s[1] - 0.025, 0, 'top');
      const lx = s[0] / 2 - 0.05, lz = s[2] / 2 - 0.05, lh = s[1] - 0.05;
      for (const [x, z] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) bx(g, leg, 0.05, lh, 0.05, x, lh / 2, z);
    } },
  table:    { size: [1.0, 0.75, 1.0], mat: 'wood', color: '#b08a5a', hp: 3, pts: 60,
    build(g, s, c) { bx(g, material(c), s[0], 0.05, s[2], 0, s[1] - 0.025, 0); cy(g, material('#6b6b75'), 0.05, s[1] - 0.05, 0, (s[1] - 0.05) / 2, 0, 8); cy(g, material('#6b6b75'), s[0] * 0.3, 0.03, 0, 0.015, 0, 16); } },
  monitor:  { size: [0.55, 0.4, 0.05], mat: 'glass', color: '#1c1c24', hp: 2, pts: 40,
    build(g, s, c, spec) {
      const dark = material(c);
      bx(g, dark, s[0] * 0.3, 0.12, 0.1, 0, 0.06, -0.01);                 // 台(首ごと1つ)
      const sh = s[1] - 0.12, sy = 0.12 + sh / 2;
      bx(g, dark, s[0], sh, 0.03, 0, sy, 0, 'body');                       // 枠
      const scr = mesh(g, 'plane', screenMaterial(spec.screen || 'spreadsheet'), s[0] * 0.92, sh * 0.88, 1, 0, sy, 0.016, 'screen');
      void scr;
    } },
  tv:       { size: [1.0, 0.6, 0.06], mat: 'glass', color: '#111', hp: 1, pts: 40,
    build(g, s, c, spec) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); mesh(g, 'plane', screenMaterial(spec.screen || 'colorbar'), s[0] * 0.94, s[1] * 0.9, 1, 0, s[1] / 2, s[2] / 2 + 0.001, 'screen'); } },
  pc:       { size: [0.18, 0.4, 0.4], mat: 'metal', color: '#2a2a30', hp: 3, pts: 30,
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); bx(g, material('#3df28a', { emissive: '#1a8a4a' }), s[0] * 0.5, 0.03, 0.01, 0, s[1] * 0.75, s[2] / 2 + 0.004); } },
  keyboard: { size: [0.45, 0.03, 0.15], mat: 'wood', color: '#2e2e36', hp: 1, pts: 10,
    build(g, s, c) { bx(g, material('#5a5a66'), s[0], s[1], s[2], 0, s[1] / 2, 0); } },
  chair:    { size: [0.5, 0.95, 0.5], mat: 'metal', color: '#334', hp: 2, pts: 30,
    build(g, s, c) {
      const m = material(c), leg = material('#55555f');
      cy(g, leg, 0.03, 0.45, 0, 0.225, 0, 8);
      bx(g, m, s[0], 0.08, s[2], 0, 0.49, 0, 'seat');
      bx(g, m, s[0] * 0.9, s[1] - 0.55, 0.06, 0, 0.53 + (s[1] - 0.55) / 2, -s[2] / 2 + 0.03, 'back');
    } },
  partition:{ size: [1.6, 1.3, 0.08], mat: 'wood', color: '#9fb3c8', hp: 2, pts: 30,
    build(g, s, c) { const f = material('#6b5a44'); bx(g, material(c), s[0] - 0.08, s[1] - 0.16, s[2] * 0.6, 0, 0.08 + (s[1] - 0.16) / 2, 0, 'panel'); bx(g, f, s[0], 0.06, s[2], 0, s[1] - 0.03, 0); bx(g, f, 0.05, s[1], s[2], -s[0] / 2 + 0.025, s[1] / 2, 0); bx(g, f, 0.05, s[1], s[2], s[0] / 2 - 0.025, s[1] / 2, 0); } },
  fluorescent:{ size: [1.2, 0.08, 0.3], mat: 'lamp', color: '#ffffff', hp: 1, pts: 50, drop: { damage: 6, radius: 0.9 },
    build(g, s) { bx(g, material('#d8d8de'), s[0], s[1] * 0.5, s[2], 0, s[1] * 0.75, 0); bx(g, material('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.9 }), s[0] * 0.96, s[1] * 0.5, s[2] * 0.7, 0, s[1] * 0.25, 0, 'tube'); } },
  pendant:  { size: [0.5, 0.35, 0.5], mat: 'lamp', color: '#e8c070', hp: 1, pts: 50, drop: { damage: 6, radius: 0.8 },
    build(g, s, c, spec) {
      mesh(g, 'cone16', material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'shade').rotation.x = Math.PI;   // 下が広い傘
      mesh(g, 'sphere', material('#fff3c0', { emissive: '#ffe9a0', emissiveIntensity: 1 }), 0.12, 0.12, 0.12, 0, s[1] * 0.3, 0, 'bulb');
      const ch = spec.chain != null ? spec.chain : 0.6;
      cy(g, material('#55555f'), 0.012, ch, 0, s[1] + ch / 2, 0, 8, 'chain');
    } },
  copier:   { size: [0.9, 1.1, 0.7], mat: 'metal', color: '#c8c8cf', hp: 5, pts: 100,
    build(g, s, c) { const m = material(c); bx(g, m, s[0], s[1] * 0.85, s[2], 0, s[1] * 0.425, 0, 'body'); bx(g, material('#8a8a92'), s[0] * 0.9, s[1] * 0.1, s[2] * 0.9, 0, s[1] * 0.9, 0, 'lid'); bx(g, material('#3a7bd5', { emissive: '#1a3a6a' }), s[0] * 0.25, 0.02, s[2] * 0.2, s[0] * 0.3, s[1] * 0.95 + 0.01, s[2] * 0.3); bx(g, material('#44444c'), s[0] * 0.6, 0.04, s[2] * 0.4, -s[0] * 0.1, s[1] * 0.5, s[2] / 2 + 0.01); } },
  bottle:   { size: [0.14, 0.32, 0.14], mat: 'bottle', color: '#78c8ff', hp: 1, pts: 15,
    build(g, s, c, spec) {
      let y0 = 0;
      if (spec.stand) { bx(g, material('#e8e8ee'), s[0] * 2.2, spec.stand, s[2] * 2.2, 0, spec.stand / 2, 0); bx(g, material('#3a7bd5', { emissive: '#1a3a6a' }), s[0] * 0.5, 0.03, 0.01, 0, spec.stand * 0.6, s[2] * 1.1 + 0.005); y0 = spec.stand; }
      const bh = s[1] - y0, m = glassAlpha ? glassMaterial() : material(c);
      cy(g, m, s[0] / 2, bh * 0.75, 0, y0 + bh * 0.375, 0, 16, 'body');
      cy(g, m, s[0] * 0.22, bh * 0.25, 0, y0 + bh * 0.875, 0, 8, 'neck');
      cy(g, material(c, { dark: 0.9 }), s[0] * 0.42, bh * 0.55, 0, y0 + bh * 0.35, 0, 16, 'water');   // 中の水
    } },
  papers:   { size: [0.3, 0.06, 0.22], mat: 'soft', color: '#f4f4f6', hp: 1, pts: 10,
    build(g, s, c) { const m = material(c); bx(g, m, s[0], s[1] * 0.5, s[2], 0, s[1] * 0.25, 0); bx(g, m, s[0] * 0.95, s[1] * 0.5, s[2] * 0.95, 0.02, s[1] * 0.75, -0.015).rotation.y = 0.15; } },
  books:    { size: [0.3, 0.26, 0.2], mat: 'wood', color: '#b04a4a', hp: 1, pts: 10,
    build(g, s, c) { const cols = [c, '#3a6ab0', '#d4a640']; const n = 3, w = s[0] / n; for (let i = 0; i < n; i++) bx(g, material(cols[i % cols.length]), w * 0.85, s[1] * (0.85 + 0.15 * ((i * 7) % 3) / 2), s[2], -s[0] / 2 + w * (i + 0.5), s[1] * (0.85 + 0.15 * ((i * 7) % 3) / 2) / 2, 0); } },
  shelf:    { size: [1.0, 0.04, 0.4], mat: 'wood', color: '#a67c52', hp: 2, pts: 20,
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'board'); } },
  shelfUnit:{ size: [1.0, 1.8, 0.4], mat: 'wood', color: '#8a6a48', hp: 3, pts: 60,
    build(g, s, c) { const m = material(c); bx(g, m, 0.05, s[1], s[2], -s[0] / 2 + 0.025, s[1] / 2, 0, 'side'); bx(g, m, 0.05, s[1], s[2], s[0] / 2 - 0.025, s[1] / 2, 0, 'side'); bx(g, material(c, { dark: 0.85 }), s[0], s[1], 0.03, 0, s[1] / 2, -s[2] / 2 + 0.015, 'back'); } },
  plate:    { size: [0.24, 0.24, 0.02], mat: 'bottle', color: '#ffffff', hp: 1, pts: 15,
    build(g, s, c, spec) {
      const r = s[0] / 2, m = material(c);
      if (spec.flat) { cy(g, m, r, s[2], 0, s[2] / 2, 0, 16); return; }
      const p = cy(g, material(spec.rim || c), r, s[2], 0, r, 0, 16); p.rotation.x = Math.PI / 2;   // 立てて飾る皿(色は rim で)
    } },
  cup:      { size: [0.1, 0.1, 0.1], mat: 'bottle', color: '#ffffff', hp: 1, pts: 15,
    build(g, s, c) { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 16, 'body'); } },
  glassCup: { size: [0.09, 0.3, 0.09], mat: 'glass', color: '#dff4ff', hp: 1, pts: 10,
    build(g, s) { const m = glassMaterial(); mesh(g, 'cone16', m, s[0], s[1] * 0.5, s[2], 0, s[1] * 0.75, 0, 'bowl'); cy(g, m, 0.008, s[1] * 0.5, 0, s[1] * 0.25, 0, 8); } },
  vase:     { size: [0.2, 0.45, 0.2], mat: 'bottle', color: '#7fb3d5', hp: 1, pts: 15,
    build(g, s, c) { const m = material(c); mesh(g, 'cone16', m, s[0], s[1] * 0.7, s[2], 0, s[1] * 0.35, 0, 'body'); cy(g, m, s[0] * 0.28, s[1] * 0.3, 0, s[1] * 0.85, 0, 8, 'neck'); } },
  teapot:   { size: [0.26, 0.2, 0.2], mat: 'bottle', color: '#ffffff', hp: 1, pts: 15,
    build(g, s, c) { const m = material(c); mesh(g, 'sphere', m, s[2], s[1] * 0.85, s[2], 0, s[1] * 0.45, 0, 'body'); const sp = cy(g, m, 0.02, s[1] * 0.6, s[2] * 0.6, s[1] * 0.6, 0, 8); sp.rotation.z = -0.9; bx(g, m, 0.02, s[1] * 0.45, 0.02, -s[2] * 0.6, s[1] * 0.5, 0); } },
  counter:  { size: [2.0, 1.0, 0.6], mat: 'stone', color: '#d9d4cc', hp: 4, pts: 80,
    build(g, s, c) { bx(g, material(c), s[0], s[1] - 0.05, s[2], 0, (s[1] - 0.05) / 2, 0, 'body'); bx(g, material('#6b5a44'), s[0] + 0.06, 0.05, s[2] + 0.06, 0, s[1] - 0.025, 0, 'top'); } },
  wallBlock:{ size: [0.5, 0.5, 0.2], mat: 'wall', color: '#e8e8ee', hp: 1, pts: 5,
    build(g, s, c) { bx(g, material(c, { flat: true }), s[0] * 0.98, s[1] * 0.98, s[2], 0, s[1] / 2, 0); } },
  // 壊せない飾り(背景に結合される)。shape: 'box' | 'cyl' | 'sphere'
  decor:    { size: [0.5, 0.5, 0.5], mat: null, color: '#888', build(g, s, c, spec) { const sh = spec.shape || 'box'; if (sh === 'cyl') cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 16); else if (sh === 'sphere') mesh(g, 'sphere', material(c), s[0], s[1], s[2], 0, s[1] / 2, 0); else bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0); } },
};
// 'wall' は world.js が grid のブロック(wallBlock)に分けて作る。ここでは既定値だけ
PARTS.wall = { size: [2.0, 3.0, 0.2], mat: 'wall', color: '#e8e8ee', grid: [4, 6, 1], collapseAt: 0.6, build() {} };

export const Parts = {
  defaults(kind) { return PARTS[kind] || PARTS.box; },
  has(kind) { return !!PARTS[kind]; },
  // 部品を作る。返り値 { group, size }。group の位置は呼ぶ側が決める(pos = 底の中心)
  make(kind, spec) {
    const def = PARTS[kind] || PARTS.box;
    const size = spec.size || def.size;
    const color = spec.color || def.color;
    const g = new THREE.Group();
    def.build(g, size, color, spec);
    return { group: g, size, color, def };
  },
  material, glassMaterial, texture, shadowTexture, setGlassAlpha,
};
