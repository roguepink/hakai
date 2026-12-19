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
const SCREEN_MAT = new Map(), TV_MAT = new Map();
// テレビ用: 黒いふちつきの画面(箱 1つで済ませる)
export function tvMaterial(kind) {
  if (TV_MAT.has(kind)) return TV_MAT.get(kind);
  const t = texture('tv:' + kind, 128, 96, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.save(); c.translate(4, 4); c.scale((w - 8) / w, (h - 8) / h); drawScreen(c, w, h, kind); c.restore(); });
  const m = new THREE.MeshBasicMaterial({ map: t });
  TV_MAT.set(kind, m);
  return m;
}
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
  cardboard:{ size: [0.5, 0.4, 0.5], mat: 'soft', color: '#d8b98a', build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0); } },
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
    build(g, s, c, spec) { bx(g, tvMaterial(spec.screen || 'colorbar'), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); void c; } },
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
  fluorescent:{ size: [1.2, 0.08, 0.3], mat: 'lamp', color: '#ffffff', hp: 1, pts: 50, drop: { damage: 2, radius: 0.9 },
    build(g, s) { bx(g, material('#d8d8de'), s[0], s[1] * 0.5, s[2], 0, s[1] * 0.75, 0); bx(g, material('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.9 }), s[0] * 0.96, s[1] * 0.5, s[2] * 0.7, 0, s[1] * 0.25, 0, 'tube'); } },
  pendant:  { size: [0.5, 0.35, 0.5], mat: 'lamp', color: '#e8c070', hp: 1, pts: 50, drop: { damage: 2, radius: 0.8 },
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
PARTS.wall = { size: [2.0, 3.0, 0.2], mat: 'wall', color: '#e8e8ee', grid: [4, 6, 1], collapseAt: 0.6, isWall: true, block: 'wallBlock', build() {} };

// ========== 2人目の係が足した部品(設計書 7-3 の残り) ==========
// ---------- 模様(canvas) ----------
function grilleMaterial() {
  return new THREE.MeshLambertMaterial({ map: texture('grille', 64, 64, (c, w, h) => {
    c.fillStyle = '#2a2622'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a433b';
    for (let y = 2; y < h; y += 6) for (let x = 2; x < w; x += 6) c.fillRect(x, y, 3, 3);
    c.fillStyle = '#1a1816'; c.beginPath(); c.arc(w / 2, h / 2, 22, 0, 6.283); c.fill(); c.fillStyle = '#3a3430'; c.beginPath(); c.arc(w / 2, h / 2, 8, 0, 6.283); c.fill();
  }) });
}
let GRILLE = null; const grille = () => (GRILLE || (GRILLE = grilleMaterial()));
let PIN_MAT = null;
function pinMaterial() {
  if (!PIN_MAT) PIN_MAT = new THREE.MeshLambertMaterial({ map: texture('pin', 16, 64, (c, w, h) => { c.fillStyle = '#f7f7f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0383c'; c.fillRect(0, 18, w, 4); c.fillRect(0, 26, w, 4); }) });
  return PIN_MAT;
}
let MIRRORBALL_MAT = null;
function mirrorBallMaterial() {
  if (!MIRRORBALL_MAT) MIRRORBALL_MAT = new THREE.MeshBasicMaterial({ map: texture('mirrorball', 64, 32, (c, w, h) => {
    c.fillStyle = '#6a7080'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { const v = 150 + ((x * 7 + y * 13) % 100); c.fillStyle = `rgb(${v},${v + 10},${v + 25})`; c.fillRect(x, y, 3, 3); }
    for (let i = 0; i < 40; i++) { c.fillStyle = '#ffffff'; const x = (i * 37) % w, y = (i * 11) % h; c.fillRect(x - x % 4, y - y % 4, 3, 3); }
  }) });
  return MIRRORBALL_MAT;
}
let LANE_MAT = null;
function laneMaterial() {
  if (!LANE_MAT) LANE_MAT = new THREE.MeshLambertMaterial({ map: texture('lane', 64, 128, (c, w, h) => {
    c.fillStyle = '#d9a86a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c4934f'; for (let x = 0; x < w; x += 8) c.fillRect(x, 0, 1, h);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(28, 0, 8, h); c.fillStyle = '#4a3a2a'; for (let i = 0; i < 7; i++) c.fillRect(8 + i * 8, 100, 2, 6);
  }), emissive: 0x332211 });
  return LANE_MAT;
}
let STRINGS_MAT = null;
function stringsMaterial() {
  if (!STRINGS_MAT) STRINGS_MAT = new THREE.MeshBasicMaterial({ map: texture('strings', 64, 64, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#f4e6b0'; for (let x = 2; x < w; x += 5) c.fillRect(x, 0, 1, h); }), transparent: true, side: THREE.DoubleSide, depthWrite: false });
  return STRINGS_MAT;
}
// ネオンの文字: 線(ストローク)の集まり。1文字 = 1メッシュ(線の箱を結合)。文字の幅 1・高さ 1.4
const NEON_FONT = {
  S: [[0.9, 1.3, 0.1, 1.3], [0.1, 1.3, 0.1, 0.75], [0.1, 0.75, 0.9, 0.75], [0.9, 0.75, 0.9, 0.1], [0.9, 0.1, 0.1, 0.1]],
  T: [[0.1, 1.3, 0.9, 1.3], [0.5, 1.3, 0.5, 0.1]],
  R: [[0.1, 0.1, 0.1, 1.3], [0.1, 1.3, 0.85, 1.3], [0.85, 1.3, 0.85, 0.75], [0.85, 0.75, 0.1, 0.75], [0.3, 0.75, 0.9, 0.1]],
  I: [[0.5, 1.3, 0.5, 0.1]],
  K: [[0.1, 0.1, 0.1, 1.3], [0.9, 1.3, 0.1, 0.7], [0.3, 0.8, 0.9, 0.1]],
  E: [[0.9, 1.3, 0.1, 1.3], [0.1, 1.3, 0.1, 0.1], [0.1, 0.1, 0.9, 0.1], [0.1, 0.7, 0.75, 0.7]],
  G: [[0.9, 1.2, 0.5, 1.3], [0.5, 1.3, 0.1, 1.0], [0.1, 1.0, 0.1, 0.4], [0.1, 0.4, 0.5, 0.1], [0.5, 0.1, 0.9, 0.4], [0.9, 0.4, 0.9, 0.7], [0.9, 0.7, 0.55, 0.7]],
  O: [[0.1, 0.4, 0.1, 1.0], [0.1, 1.0, 0.5, 1.3], [0.5, 1.3, 0.9, 1.0], [0.9, 1.0, 0.9, 0.4], [0.9, 0.4, 0.5, 0.1], [0.5, 0.1, 0.1, 0.4]],
  '!': [[0.5, 1.3, 0.5, 0.5], [0.5, 0.25, 0.5, 0.1]],
  '★': [[0.5, 1.3, 0.75, 0.15], [0.75, 0.15, 0.05, 0.85], [0.05, 0.85, 0.95, 0.85], [0.95, 0.85, 0.25, 0.15], [0.25, 0.15, 0.5, 1.3]],
  A: [[0.1, 0.1, 0.5, 1.3], [0.5, 1.3, 0.9, 0.1], [0.25, 0.55, 0.75, 0.55]],
  L: [[0.1, 1.3, 0.1, 0.1], [0.1, 0.1, 0.9, 0.1]],
  N: [[0.1, 0.1, 0.1, 1.3], [0.1, 1.3, 0.9, 0.1], [0.9, 0.1, 0.9, 1.3]],
  B: [[0.1, 0.1, 0.1, 1.3], [0.1, 1.3, 0.8, 1.3], [0.8, 1.3, 0.8, 0.75], [0.8, 0.75, 0.1, 0.75], [0.8, 0.75, 0.9, 0.1], [0.9, 0.1, 0.1, 0.1]],
  W: [[0.05, 1.3, 0.25, 0.1], [0.25, 0.1, 0.5, 0.8], [0.5, 0.8, 0.75, 0.1], [0.75, 0.1, 0.95, 1.3]],
  '-': [[0.2, 0.7, 0.8, 0.7]],
};
const NEON_GEO = new Map(), NEON_MATS = new Map();
function neonLetterGeometry(ch) {
  if (NEON_GEO.has(ch)) return NEON_GEO.get(ch);
  const strokes = NEON_FONT[ch] || NEON_FONT['-'];
  const pos = [], nor = [];
  const base = GEO.box.index ? GEO.box.toNonIndexed() : GEO.box.clone();
  const bp = base.attributes.position, bn = base.attributes.normal;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const TH = 0.07;
  for (const [x0, y0, x1, y1] of strokes) {
    const len = Math.hypot(x1 - x0, y1 - y0) + TH * 0.6;
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.atan2(y1 - y0, x1 - x0));
    m4.compose(p.set((x0 + x1) / 2, (y0 + y1) / 2, 0), q, s.set(len, TH, TH));
    for (let i = 0; i < bp.count; i++) {
      v.set(bp.getX(i), bp.getY(i), bp.getZ(i)).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
      n.set(bn.getX(i), bn.getY(i), bn.getZ(i)).applyQuaternion(q); nor.push(n.x, n.y, n.z);
    }
  }
  base.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  NEON_GEO.set(ch, g);
  return g;
}
function neonMaterial(color) {
  let m = NEON_MATS.get(color);
  if (!m) { m = new THREE.MeshBasicMaterial({ color }); NEON_MATS.set(color, m); }
  return m;
}
let warned = {};
function warnKind(kind) { if (!warned[kind]) { warned[kind] = 1; console.warn('知らない部品 ' + kind + ' → 箱で代用'); } }

// ---------- 楽器店 ----------
const GOLD = '#d9b24a', GOLD_E = { emissive: '#3a2a08' };
Object.assign(PARTS, {
  // ドラムの部品(drumKit が展開する)。stand: 下に細い脚を出す高さ
  drum:   { size: [0.6, 0.6, 0.45], mat: 'inst', color: '#c0392b', hp: 2, pts: 40, sound: 'drum',
    build(g, s, c) { const d = cy(g, material(c), s[1] / 2, s[2], 0, s[1] / 2, 0, 16, 'body'); d.rotation.x = Math.PI / 2; cy(g, material('#f2ead8'), s[1] / 2 * 0.98, 0.02, 0, s[1] / 2, s[2] / 2, 16, 'skin').rotation.x = Math.PI / 2; bx(g, material('#55555f'), 0.04, 0.06, 0.3, 0, 0.03, 0); } },
  snare:  { size: [0.36, 0.14, 0.36], mat: 'inst', color: '#e8e8ee', hp: 1, pts: 40, sound: 'snare',
    build(g, s, c, spec) { const st = spec.stand != null ? spec.stand : 0.5; cy(g, material('#55555f'), 0.02, st, 0, st / 2, 0, 8); cy(g, material(c), s[0] / 2, s[1], 0, st + s[1] / 2, 0, 16, 'body'); cy(g, material('#f2ead8'), s[0] / 2 * 0.96, 0.015, 0, st + s[1] + 0.005, 0, 16, 'skin'); } },
  tom:    { size: [0.3, 0.22, 0.3], mat: 'inst', color: '#c0392b', hp: 1, pts: 40, sound: 'tom',
    build(g, s, c, spec) { const st = spec.stand != null ? spec.stand : 0; if (st > 0) cy(g, material('#55555f'), 0.02, st, 0, st / 2, 0, 8); cy(g, material(c), s[0] / 2, s[1], 0, st + s[1] / 2, 0, 16, 'body'); cy(g, material('#f2ead8'), s[0] / 2 * 0.96, 0.015, 0, st + s[1] + 0.005, 0, 16, 'skin'); } },
  cymbal: { size: [0.44, 0.04, 0.44], mat: 'inst', color: GOLD, hp: 1, pts: 40, sound: 'cymbal', debris: { count: [6, 8], shape: 'shard' },
    build(g, s, c, spec) { const st = spec.stand != null ? spec.stand : 1.0; cy(g, material('#55555f'), 0.015, st, 0, st / 2, 0, 8); cy(g, material(c, GOLD_E), s[0] / 2, 0.012, 0, st + 0.006, 0, 16, 'body'); } },
  hihat:  { size: [0.3, 0.06, 0.3], mat: 'inst', color: GOLD, hp: 1, pts: 40, sound: 'hihat', debris: { count: [6, 8], shape: 'shard' },
    build(g, s, c, spec) { const st = spec.stand != null ? spec.stand : 0.8; cy(g, material('#55555f'), 0.015, st, 0, st / 2, 0, 8); cy(g, material(c, GOLD_E), s[0] / 2, 0.01, 0, st, 0, 16, 'body'); cy(g, material(c, GOLD_E), s[0] / 2, 0.01, 0, st + 0.04, 0, 16, 'body'); } },
  // ドラムセット = 9部品に展開(バス・スネア・タム 3・シンバル 3・ハイハット)
  drumKit:{ size: [1.5, 1.4, 1.2], mat: 'inst', color: '#c0392b',
    expand(spec) {
      const [x, , z] = spec.pos, c = spec.color || '#c0392b', id = spec.id || 'drums', grp = spec.group;
      return [
        { id: id + 'Bass', kind: 'drum', pos: [x, 0, z + 0.1], size: [0.6, 0.58, 0.45], color: c, group: grp },
        { id: id + 'Snare', kind: 'snare', pos: [x - 0.42, 0, z + 0.4], stand: 0.5, color: '#e8e8ee', group: grp },
        { id: id + 'Tom1', kind: 'tom', pos: [x - 0.2, 0.6, z - 0.05], size: [0.28, 0.22, 0.28], color: c, group: grp },
        { id: id + 'Tom2', kind: 'tom', pos: [x + 0.2, 0.6, z - 0.05], size: [0.3, 0.24, 0.3], color: c, group: grp },
        { id: id + 'Tom3', kind: 'tom', pos: [x + 0.5, 0, z + 0.35], stand: 0.25, size: [0.38, 0.32, 0.38], color: c, group: grp },
        { id: id + 'Cym1', kind: 'cymbal', pos: [x - 0.62, 0, z - 0.2], stand: 1.1, size: [0.4, 0.04, 0.4], group: grp },
        { id: id + 'Cym2', kind: 'cymbal', pos: [x + 0.62, 0, z - 0.25], stand: 1.25, size: [0.46, 0.04, 0.46], group: grp },
        { id: id + 'Cym3', kind: 'cymbal', pos: [x + 0.3, 0, z - 0.55], stand: 1.0, size: [0.4, 0.04, 0.4], group: grp },
        { id: id + 'Hat', kind: 'hihat', pos: [x - 0.72, 0, z + 0.45], stand: 0.8, group: grp },
      ];
    }, build() {} },
  // ピアノの部品
  pianoKey: { size: [0.16, 0.03, 0.3], mat: 'inst', color: '#fafaf5', hp: 1, pts: 20, sound: 'piano', debris: { count: [4, 6], shape: 'splinter' },
    build(g, s, c) { bx(g, material(c), s[0] * 0.92, s[1], s[2], 0, s[1] / 2, 0, 'body'); bx(g, material('#111'), s[0] * 0.5, s[1] * 1.5, s[2] * 0.5, s[0] * 0.5, s[1] * 0.9, -s[2] * 0.2); } },
  pianoLid: { size: [1.4, 0.04, 1.1], mat: 'inst', color: '#141418', hp: 2, pts: 60, sound: 'pianoLid',
    build(g, s, c) { const m = bx(g, material(c), s[0], s[1], s[2], 0, s[2] * 0.33, -s[2] * 0.06, 'body'); m.rotation.x = -0.62; cy(g, material('#55555f'), 0.015, s[2] * 0.7, s[0] * 0.3, s[2] * 0.33, s[2] * 0.25, 8).rotation.x = 0.2; } },
  pianoBody:{ size: [1.5, 0.32, 1.4], mat: 'inst', color: '#141418', hp: 4, pts: 300, sound: 'pianoCrash', crash: true, dropDamage: 10, dropRadius: 1.2, debris: { count: [18, 24], shape: 'splinter' },
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); bx(g, material(c), s[0] * 0.98, 0.06, 0.34, 0, s[1] * 0.3, s[2] / 2 + 0.17, 'keybed'); bx(g, material('#d9b24a', GOLD_E), s[0] * 0.3, 0.02, 0.02, 0, s[1] + 0.01, s[2] * 0.2); } },
  pianoLeg: { size: [0.1, 0.6, 0.1], mat: 'inst', color: '#141418', hp: 2, pts: 30, sound: 'pianoLeg', debris: { count: [4, 6], shape: 'splinter' },
    build(g, s, c) { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 8, 'body'); cy(g, material('#d9b24a'), s[0] * 0.7, 0.03, 0, 0.015, 0, 8); } },
  // グランドピアノ = 白鍵 8・屋根・胴・脚 3 に展開。脚 3本が折れると胴が落ちて大音響(needs)
  piano:  { size: [1.5, 1.4, 1.4], mat: 'inst', color: '#141418',
    expand(spec) {
      const [x, , z] = spec.pos, c = spec.color || '#141418', id = spec.id || 'piano', grp = spec.group, LH = 0.6;
      const out = [];
      const legs = [[-0.6, 0.55], [0.6, 0.55], [0, -0.55]];
      legs.forEach(([dx, dz], i) => out.push({ id: id + 'Leg' + i, kind: 'pianoLeg', pos: [x + dx, 0, z + dz], color: c, group: grp }));
      out.push({ id: id + 'Body', kind: 'pianoBody', pos: [x, LH, z], color: c, group: grp, needs: legs.map((_, i) => id + 'Leg' + i) });
      out.push({ id: id + 'Lid', kind: 'pianoLid', pos: [x, LH + 0.32, z - 0.1], color: c, group: grp, on: id + 'Body' });
      for (let i = 0; i < 8; i++) out.push({ id: id + 'Key' + i, kind: 'pianoKey', pos: [x - 0.56 + i * 0.16, LH + 0.126, z + 0.87], note: i, group: grp, on: id + 'Body' });
      return out;
    }, build() {} },
  guitar: { size: [0.36, 1.0, 0.1], mat: 'inst', color: '#c0392b', hp: 1, pts: 40, sound: 'guitar',
    build(g, s, c, spec) {
      const m = material(c), lean = spec.lean != null ? spec.lean : -0.18;
      const body = bx(g, m, s[0], s[1] * 0.42, s[2] * 0.6, 0, s[1] * 0.22, 0, 'body'); body.rotation.x = lean;
      const neck = bx(g, material('#d8b070'), s[0] * 0.2, s[1] * 0.6, s[2] * 0.3, 0, s[1] * 0.68, -s[1] * 0.68 * Math.sin(lean) * 0.9, 'neck'); neck.rotation.x = lean;
      const head = bx(g, material('#2a1a10'), s[0] * 0.3, s[1] * 0.1, s[2] * 0.3, 0, s[1] * 0.98, -s[1] * 0.98 * Math.sin(lean) * 0.9, 'head'); head.rotation.x = lean;
    } },
  amp:    { size: [0.6, 0.5, 0.35], mat: 'metal', color: '#1e1c1a', hp: 3, pts: 60, sound: 'amp',
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); mesh(g, 'plane', grille(), s[0] * 0.9, s[1] * 0.78, 1, 0, s[1] * 0.45, s[2] / 2 + 0.002, 'grille'); bx(g, material('#d9b24a', GOLD_E), s[0] * 0.6, 0.02, 0.02, 0, s[1] * 0.92, s[2] / 2 + 0.005); } },
  // 金管: shape = 'trumpet'(横向き) 'horn'(丸い) 'tuba'(縦の大きいラッパ)
  brass:  { size: [0.5, 0.2, 0.2], mat: 'metal', color: GOLD, hp: 2, pts: 40, sound: 'brass', debris: { count: [4, 8], shape: 'chunk' },
    build(g, s, c, spec) {
      const m = material(c, GOLD_E), sh = spec.shape || 'trumpet';
      if (sh === 'tuba') { cy(g, m, s[0] * 0.22, s[1] * 0.7, 0, s[1] * 0.35, 0, 16, 'body'); const bell = mesh(g, 'cone16', m, s[0], s[1] * 0.45, s[0], 0, s[1] * 0.78, 0, 'bell'); void bell; }
      else if (sh === 'horn') { mesh(g, 'sphere', m, s[0] * 0.7, s[1] * 0.9, s[2] * 0.5, 0, s[1] * 0.5, 0, 'body'); const b = mesh(g, 'cone16', m, s[1] * 1.1, s[0] * 0.5, s[1] * 1.1, s[0] * 0.35, s[1] * 0.45, 0, 'bell'); b.rotation.z = -Math.PI / 2; }
      else { const t = cy(g, m, s[1] * 0.25, s[0] * 0.75, -s[0] * 0.1, s[1] * 0.5, 0, 8, 'body'); t.rotation.z = Math.PI / 2; const b = mesh(g, 'cone16', m, s[1], s[0] * 0.3, s[1], s[0] * 0.38, s[1] * 0.5, 0, 'bell'); b.rotation.z = -Math.PI / 2; }
    } },
  gong:   { size: [1.2, 1.6, 0.3], mat: 'metal', color: GOLD, hp: 3, pts: 150, sound: 'gong', shakeHit: 0.6, debris: { count: [8, 12], shape: 'shard' },
    build(g, s, c) {
      const f = material('#4a2a1a'); bx(g, f, 0.06, s[1], 0.06, -s[0] / 2 + 0.03, s[1] / 2, 0); bx(g, f, 0.06, s[1], 0.06, s[0] / 2 - 0.03, s[1] / 2, 0); bx(g, f, s[0], 0.06, 0.06, 0, s[1] - 0.03, 0);
      const d = cy(g, material(c, GOLD_E), s[0] * 0.42, 0.04, 0, s[1] * 0.5, 0, 16, 'body'); d.rotation.x = Math.PI / 2;
      cy(g, material('#8a6a20'), s[0] * 0.1, 0.06, 0, s[1] * 0.5, 0.01, 16).rotation.x = Math.PI / 2;
    } },
  harp:   { size: [0.9, 1.7, 0.4], mat: 'inst', color: GOLD, hp: 2, pts: 80, sound: 'harp',
    build(g, s, c) {
      const m = material(c, GOLD_E);
      bx(g, m, 0.08, s[1], 0.1, s[0] / 2 - 0.04, s[1] / 2, 0, 'pillar');                                   // 柱
      const sb = bx(g, material('#8a5a2a'), 0.16, s[1] * 0.95, 0.3, -s[0] / 2 + 0.2, s[1] * 0.48, 0, 'board'); sb.rotation.z = -0.28;   // 胴
      const nk = bx(g, m, s[0], 0.08, 0.1, 0, s[1] - 0.1, 0, 'neck'); nk.rotation.z = 0.18;                   // 首
      mesh(g, 'plane', stringsMaterial(), s[0] * 0.7, s[1] * 0.8, 1, 0.05, s[1] * 0.48, 0, 'strings');
    } },
  spot:   { size: [0.26, 0.4, 0.26], mat: 'lamp', color: '#2a2a30', hp: 1, pts: 50, drop: { damage: 2, radius: 0.9 },
    build(g, s, c, spec) {
      const ch = spec.chain != null ? spec.chain : 0.25;
      cy(g, material('#55555f'), 0.015, ch, 0, s[1] + ch / 2, 0, 8, 'chain'); bx(g, material('#55555f'), s[0] * 1.2, 0.03, 0.03, 0, s[1] - 0.02, 0);
      const can = cy(g, material(c), s[0] / 2, s[1] * 0.75, 0, s[1] * 0.5, 0, 16, 'body'); can.rotation.x = 0.55;
      const lens = cy(g, material('#fff6c8', { emissive: '#ffe8a0', emissiveIntensity: 1 }), s[0] * 0.44, 0.02, 0, s[1] * 0.5 - s[1] * 0.37 * Math.cos(0.55), s[1] * 0.37 * Math.sin(0.55), 16, 'bulb'); lens.rotation.x = 0.55;
    } },
  rail:   { size: [0.04, 1.2, 0.04], mat: 'metal', color: '#9a9aa4', hp: 2, pts: 20,
    build(g, s, c, spec) { if (spec.flat) { const m = cy(g, material(c), s[1] / 2, s[0], 0, s[1] / 2, 0, 8, 'body'); m.rotation.z = Math.PI / 2; } else { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 8, 'body'); if (!spec.noFoot) cy(g, material('#55555f'), s[0] * 2.5, 0.02, 0, 0.01, 0, 8); } } },
  // ---------- 電器店 ----------
  fridge: { size: [0.8, 1.8, 0.7], mat: 'metal', color: '#dfe3e8', hp: 4, pts: 100, debris: { count: [8, 12], shape: 'chunk', size: 0.14 },
    build(g, s, c) { const m = material(c); bx(g, m, s[0], s[1], s[2] * 0.9, 0, s[1] / 2, -s[2] * 0.05, 'body'); bx(g, material(c, { dark: 0.93 }), s[0] * 0.96, s[1] * 0.62, 0.06, 0, s[1] * 0.68, s[2] * 0.42, 'door'); bx(g, material(c, { dark: 0.93 }), s[0] * 0.96, s[1] * 0.34, 0.06, 0, s[1] * 0.18, s[2] * 0.42, 'door'); bx(g, material('#8a8a92'), 0.03, s[1] * 0.4, 0.03, s[0] * 0.38, s[1] * 0.6, s[2] * 0.47); } },
  washer: { size: [0.6, 0.85, 0.6], mat: 'metal', color: '#eef0f3', hp: 4, pts: 60,
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); const w = cy(g, glassMaterial(), s[0] * 0.3, 0.03, 0, s[1] * 0.48, s[2] / 2 + 0.01, 16, 'glass'); w.rotation.x = Math.PI / 2; const r = cy(g, material('#9a9aa4'), s[0] * 0.34, 0.02, 0, s[1] * 0.48, s[2] / 2, 16, 'ring'); r.rotation.x = Math.PI / 2; bx(g, material('#3a7bd5', { emissive: '#1a3a6a' }), s[0] * 0.5, 0.04, 0.01, 0, s[1] * 0.92, s[2] / 2 + 0.005); } },
  microwave:{ size: [0.5, 0.3, 0.4], mat: 'metal', color: '#c8c8cf', hp: 2, pts: 30,
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); bx(g, material('#1a1a20'), s[0] * 0.6, s[1] * 0.7, 0.01, -s[0] * 0.12, s[1] / 2, s[2] / 2 + 0.005, 'glass'); } },
  vendingBody:{ size: [0.9, 1.8, 0.7], mat: 'metal', color: '#d6453a', hp: 3, pts: 100, debris: { count: [8, 12], shape: 'chunk', size: 0.14 },
    build(g, s, c) { const m = material(c); bx(g, m, s[0], s[1], s[2], 0, s[1] / 2, -0.01, 'body'); bx(g, material('#1a1a20'), s[0] * 0.8, s[1] * 0.55, s[2] * 0.9, 0, s[1] * 0.62, 0.0, 'inside'); bx(g, material('#2a2a30'), s[0] * 0.7, s[1] * 0.12, 0.03, 0, s[1] * 0.12, s[2] / 2 + 0.01); bx(g, material('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }), s[0] * 0.8, s[1] * 0.08, 0.02, 0, s[1] * 0.94, s[2] / 2 + 0.01); } },
  // 自動販売機 = 本体(金属 3)+ 前面ガラス(1発)+ 中の缶 12(ガラスが割れると転がり出る: rollOn)
  vending:{ size: [0.9, 1.8, 0.7], mat: 'metal', color: '#d6453a',
    expand(spec) {
      const [x, , z] = spec.pos, c = spec.color || '#d6453a', id = spec.id || 'vend', grp = spec.group;
      const dir = spec.rollDir || [0, 0, -1], out = [];
      out.push({ id: id + 'Body', kind: 'vendingBody', pos: [x, 0, z], size: [0.9, 1.8, 0.7], color: c, group: grp });
      out.push({ id: id + 'Glass', kind: 'glassPane', pos: [x, 0.62, z + 0.36], size: [0.72, 1.0, 0.03], pts: 20, group: grp });
      const cols = ['#e8413c', '#3a7bd5', '#f2c230', '#3ab06a'];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) out.push({ id: id + 'Can' + (r * 3 + i), kind: 'can', pos: [x - 0.22 + i * 0.22, 0.66 + r * 0.24, z + 0.22], color: cols[(r + i) % 4], rollOn: id + 'Glass', roll: { dir: [dir[0] + (i - 1) * 0.15, 0, dir[2]], speed: 3.5 + r * 0.4 }, group: grp });
      return out;
    }, build() {} },
  can:    { size: [0.066, 0.12, 0.066], mat: 'metal', color: '#e8413c', hp: 1, pts: 10, sound: 'can', debris: { count: [3, 4], shape: 'chunk' },
    build(g, s, c) { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 8, 'body'); } },
  arcade: { size: [0.7, 1.7, 0.7], mat: 'metal', color: '#2b2440', hp: 3, pts: 100, debris: { count: [8, 12], shape: 'chunk', size: 0.14 },
    build(g, s, c, spec) { const m = material(c); bx(g, m, s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); mesh(g, 'plane', screenMaterial(spec.screen || 'logo'), s[0] * 0.8, s[1] * 0.3, 1, 0, s[1] * 0.68, s[2] / 2 + 0.002, 'glass'); const p = bx(g, material('#3a3250'), s[0] * 0.96, 0.06, s[2] * 0.45, 0, s[1] * 0.5, s[2] * 0.35, 'panel'); p.rotation.x = -0.25; bx(g, material('#ff4fa3', { emissive: '#ff2a8a', emissiveIntensity: 0.9 }), s[0] * 0.9, s[1] * 0.08, 0.04, 0, s[1] * 0.95, s[2] / 2 - 0.02, 'marquee'); } },
  register:{ size: [0.5, 0.35, 0.45], mat: 'metal', color: '#9a9aa4', hp: 2, pts: 30,
    build(g, s, c) { bx(g, material(c), s[0], s[1] * 0.5, s[2], 0, s[1] * 0.25, 0, 'body'); const d = bx(g, material('#1c1c24'), s[0] * 0.7, s[1] * 0.5, 0.03, 0, s[1] * 0.75, -s[2] * 0.3, 'glass'); d.rotation.x = -0.2; bx(g, material('#44444c'), s[0] * 0.8, 0.03, s[2] * 0.45, 0, s[1] * 0.52, s[2] * 0.2); } },
  ledBar: { size: [2.4, 0.05, 0.08], mat: 'lamp', color: '#9a9aa4', hp: 1, pts: 60, drop: { damage: 1, radius: 1.3 },
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] * 0.75, 0); bx(g, material('#ffffff', { emissive: '#dff4ff', emissiveIntensity: 1 }), s[0] * 0.98, s[1] * 0.5, s[2] * 0.7, 0, s[1] * 0.25, 0, 'tube'); } },
  speaker:{ size: [0.4, 1.2, 0.35], mat: 'wood', color: '#1e1c1a', hp: 3, pts: 60,
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); mesh(g, 'plane', grille(), s[0] * 0.86, s[1] * 0.92, 1, 0, s[1] / 2, s[2] / 2 + 0.002, 'grille'); } },
  phone:  { size: [0.07, 0.14, 0.012], mat: 'metal', color: '#1c1c24', hp: 1, pts: 10, debris: { count: [3, 4], shape: 'shard' },
    build(g, s, c, spec) { const st = spec.stand || 0; const b = bx(g, material(c), s[0], s[1], s[2], 0, st + s[1] / 2, 0, 'body'); b.rotation.x = -0.25; const sc = bx(g, material(spec.screenColor || '#5ee0ff', { emissive: spec.screenColor || '#2a9ad0', emissiveIntensity: 0.9 }), s[0] * 0.85, s[1] * 0.9, 0.004, 0, st + s[1] / 2 + 0.002, s[2] / 2 + 0.002, 'glass'); sc.rotation.x = -0.25; sc.position.z += 0.014; } },
  // ガラスの陳列ケース = 土台(木・壊せる)+ 4面のガラス(前は 壊せない細い柱があった → なくした)。
  //   中の物はステージが置く(on: spec.id + 'B' と書くと、土台が壊れたとき一緒に落ちる)
  glassCase:{ size: [1.0, 1.5, 0.6], mat: 'glass', color: '#2a2a33',
    expand(spec) {
      const [x, , z] = spec.pos, s = spec.size || [1.0, 1.5, 0.6], base = spec.base != null ? spec.base : 0.3, grp = spec.group || 'cases', gh = s[1] - base;
      const bid = (spec.id || ('case' + x.toFixed(2) + z.toFixed(2))) + 'B', col = spec.color || '#2a2a33';
      const out = [{ id: bid, kind: 'box', pos: [x, 0, z], size: [s[0], base, s[2]], color: col, mat: 'wood', hp: 3, pts: 30 }];
      out.push({ kind: 'glassPane', pos: [x, base, z + s[2] / 2], size: [s[0], gh, 0.03], pts: 20, group: grp, on: bid });
      out.push({ kind: 'glassPane', pos: [x, base, z - s[2] / 2], size: [s[0], gh, 0.03], pts: 20, group: grp, on: bid });
      out.push({ kind: 'glassPane', pos: [x - s[0] / 2, base, z], size: [s[2], gh, 0.03], pts: 20, group: grp, rot: [0, Math.PI / 2, 0], on: bid });
      out.push({ kind: 'glassPane', pos: [x + s[0] / 2, base, z], size: [s[2], gh, 0.03], pts: 20, group: grp, rot: [0, Math.PI / 2, 0], on: bid });
      return out;
    }, build() {} },
  // ---------- 倉庫 ----------
  barrel: { size: [0.6, 0.9, 0.6], mat: 'metal', color: '#8a8f98', hp: 2, pts: 60,
    build(g, s, c) { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 16, 'body'); cy(g, material(c, { dark: 0.75 }), s[0] / 2 * 1.03, 0.05, 0, s[1] * 0.5, 0, 16, 'band'); } },
  shutterBlock:{ size: [0.5, 0.5, 0.1], mat: 'wall', color: '#8a8f98', hp: 1, pts: 5,
    build(g, s, c) { bx(g, material(c, { flat: true }), s[0] * 0.99, s[1] * 0.92, s[2], 0, s[1] / 2, 0); } },
  shutter:{ size: [3.0, 2.0, 0.1], mat: 'wall', color: '#8a8f98', grid: [6, 4, 1], collapseAt: 0.6, isWall: true, block: 'shutterBlock', build() {} },
  pallet: { size: [1.2, 0.72, 1.0], mat: 'wood', color: '#c59a62', hp: 1, pts: 100, drop: { damage: 10, radius: 1.1 }, debris: { count: [16, 22], shape: 'chunk' },
    build(g, s, c, spec) {
      const pm = material(c, { dark: 0.85 });
      bx(g, pm, s[0], 0.1, s[2], 0, 0.05, 0, 'board'); bx(g, pm, s[0], 0.04, 0.1, 0, 0.12, -s[2] * 0.4); bx(g, pm, s[0], 0.04, 0.1, 0, 0.12, s[2] * 0.4);
      const cs = 0.5;
      for (const [dx, dz] of [[-0.28, -0.22], [0.28, -0.22], [-0.28, 0.22], [0.28, 0.22]]) bx(g, crateMaterial(), cs, cs, cs, dx, 0.14 + cs / 2, dz, 'crate');
      const rope = material('#6b5a44'), top = spec.hook != null ? spec.hook : 1.6;
      for (const [dx, dz] of [[-s[0] / 2, -s[2] / 2], [s[0] / 2, -s[2] / 2], [-s[0] / 2, s[2] / 2], [s[0] / 2, s[2] / 2]]) { const r = cy(g, rope, 0.012, Math.hypot(top, dx, dz), dx / 2, top / 2, dz / 2, 8, 'rope'); r.lookAt(0, top, 0); r.rotateX(Math.PI / 2); }
      cy(g, material('#55555f'), 0.03, 0.4, 0, top + 0.2, 0, 8, 'hook');
    } },
  tire:   { size: [0.7, 0.25, 0.7], mat: 'soft', color: '#1e1e22', hp: 2, pts: 20,
    build(g, s, c) { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 16, 'body'); cy(g, material('#9a9aa4'), s[0] * 0.3, s[1] * 1.02, 0, s[1] / 2, 0, 16, 'hub'); } },
  // ---------- ボウリング ----------
  ball:   { size: [0.22, 0.22, 0.22], mat: 'roll', color: '#2244aa', hp: 3, pts: 50, roll: { speed: 6, dir: [0, 0, -1], hitPad: 0.3 },
    build(g, s, c) { mesh(g, 'sphere', material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  pin:    { size: [0.1, 0.38, 0.1], mat: 'wood', color: '#f7f7f2', hp: 1, pts: 30, sound: 'pin', spark: { chance: 0.3, radius: 0.36, delay: 0.08 }, debris: { count: [3, 5], shape: 'chunk' },
    build(g, s) { cy(g, pinMaterial(), s[0] / 2, s[1], 0, s[1] / 2, 0, 16, 'body'); } },
  // ネオン看板: text の文字を管で描く。hp = 文字数。1発ごとに1文字消える(main が 'chip' で消す)
  neon:   { size: [2.0, 0.6, 0.1], mat: 'glass', color: '#ff4fd8', hp: 1, pts: 10, sound: 'neonPop', debris: { count: [6, 10], shape: 'shard' },
    build(g, s, c, spec) {
      const text = spec.text || 'GO!', n = text.length, sc = s[1] / 1.4, pitch = sc * 0.85, w = pitch * n;
      bx(g, material('#15121c'), w + sc * 0.4, s[1] + sc * 0.3, 0.04, 0, s[1] / 2, -0.03, 'board');
      const mat = neonMaterial(c);
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(neonLetterGeometry(text[i]), mat); m.scale.set(sc, sc, sc); m.position.set(-w / 2 + pitch * (i + 0.5) - sc * 0.5, 0, 0); m.userData.tag = 'letter'; g.add(m); }
    } },
  mirrorBall:{ size: [0.6, 0.6, 0.6], mat: 'lamp', color: '#c8d0e0', hp: 1, pts: 150, drop: { damage: 2, radius: 0.8 }, spin: 0.6, debris: { count: [40, 40], shape: 'shard' },
    build(g, s, c, spec) { mesh(g, 'sphere', mirrorBallMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); const ch = spec.chain != null ? spec.chain : 0.5; cy(g, material('#55555f'), 0.012, ch, 0, s[1] + ch / 2, 0, 8, 'chain'); } },
  bench:  { size: [1.2, 0.8, 0.45], mat: 'wood', color: '#8a5a2a', hp: 2, pts: 40,
    build(g, s, c) { const m = material(c), leg = material('#3a3a40'); bx(g, m, s[0], 0.06, s[2], 0, 0.42, 0, 'seat'); bx(g, m, s[0], s[1] - 0.5, 0.05, 0, 0.5 + (s[1] - 0.5) / 2, -s[2] / 2 + 0.03, 'back'); bx(g, leg, 0.05, 0.42, s[2] * 0.9, -s[0] / 2 + 0.08, 0.21, 0); bx(g, leg, 0.05, 0.42, s[2] * 0.9, s[0] / 2 - 0.08, 0.21, 0); } },
  laneBoard:{ size: [1.0, 0.03, 3.0], mat: 'wood', color: '#d9a86a', hp: 2, pts: 20, debris: { count: [6, 10], shape: 'splinter' },
    build(g, s) { bx(g, laneMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
});

// ========== 3人目の係が足した部品(ステージ7〜10・車・花火) ==========
// ---------- 形をまとめる(1メッシュにする)。unit 空間で作って辞書に入れる ----------
const MERGED = new Map();
function mergeParts(key, list) {   // list = [{ geo, p:[x,y,z], r:[x,y,z], s:[x,y,z] }]
  if (MERGED.has(key)) return MERGED.get(key);
  const pos = [], nor = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const it of list) {
    const base = it.geo.index ? it.geo.toNonIndexed() : it.geo;
    const bp = base.attributes.position, bn = base.attributes.normal;
    e.set(...(it.r || [0, 0, 0])); q.setFromEuler(e);
    m4.compose(v.set(...(it.p || [0, 0, 0])), q, new THREE.Vector3(...(it.s || [1, 1, 1])));
    nm.getNormalMatrix(m4);
    for (let i = 0; i < bp.count; i++) {
      v.set(bp.getX(i), bp.getY(i), bp.getZ(i)).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
      n.set(bn.getX(i), bn.getY(i), bn.getZ(i)).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
    }
    if (base !== it.geo) base.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  MERGED.set(key, g);
  return g;
}
const TORUS = new THREE.TorusGeometry(0.5, 0.035, 4, 24);
const TORUS_FAT = new THREE.TorusGeometry(0.5, 0.09, 6, 24);
const DROP = new THREE.OctahedronGeometry(0.5, 0);
// シャンデリアの形(直径 1・高さ 1 の unit。輪 3段+しずく 60)
function chandelierGeos() {
  const rings = [], drops = [];
  const tiers = [[0.5, 0.22, 24], [0.36, 0.5, 20], [0.22, 0.76, 16]];   // [半径, 高さ, しずくの数]
  for (const [r, y, n] of tiers) {
    rings.push({ geo: TORUS, p: [0, y, 0], r: [Math.PI / 2, 0, 0], s: [r * 2, r * 2, r * 2] });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; drops.push({ geo: DROP, p: [Math.cos(a) * r, y - 0.07, Math.sin(a) * r], s: [0.045, 0.11, 0.045] }); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; rings.push({ geo: GEO.box, p: [Math.cos(a) * r / 2, y + 0.02, Math.sin(a) * r / 2], r: [0, -a, 0], s: [r, 0.02, 0.02] }); }   // 輪の腕
  }
  rings.push({ geo: GEO.cyl8, p: [0, 0.55, 0], s: [0.06, 0.9, 0.06] });          // まん中の柱
  rings.push({ geo: GEO.sphere, p: [0, 0.08, 0], s: [0.16, 0.22, 0.16] });       // 下の玉
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; drops.push({ geo: DROP, p: [Math.cos(a) * 0.08, 0.0, Math.sin(a) * 0.08], s: [0.05, 0.14, 0.05] }); }
  return { rings: mergeParts('chand:rings', rings), drops: mergeParts('chand:drops', drops) };
}
// 透明な色ガラス(色ごとに1つ)
const TINT = new Map();
function tintedGlass(color) {
  if (!glassAlpha) return material(color, { emissive: color, emissiveIntensity: 0.25 });
  let m = TINT.get(color);
  if (!m) { m = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, emissive: new THREE.Color(color).multiplyScalar(0.35), side: THREE.DoubleSide }); TINT.set(color, m); }
  return m;
}
// 抽象画(canvas の色面・3種)
function paintingMaterial(n) {
  const k = 'art' + (n % 3);
  if (SCREEN_MAT.has(k)) return SCREEN_MAT.get(k);
  const t = texture(k, 96, 128, (c, w, h) => {
    const sets = [['#f4efe4', '#e63946', '#1d3557', '#f1c40f'], ['#1d1d2b', '#ff7f50', '#48cae4', '#ffffff'], ['#f8f3e6', '#2a9d8f', '#e9c46a', '#e76f51']][n % 3];
    c.fillStyle = sets[0]; c.fillRect(0, 0, w, h);
    if (n % 3 === 0) { c.fillStyle = sets[1]; c.fillRect(8, 10, 50, 60); c.fillStyle = sets[2]; c.fillRect(40, 70, 48, 48); c.fillStyle = sets[3]; c.fillRect(12, 84, 22, 30); c.fillStyle = '#111'; c.fillRect(0, 70, w, 4); c.fillRect(58, 0, 4, h); }
    else if (n % 3 === 1) { c.fillStyle = sets[1]; c.beginPath(); c.arc(48, 46, 30, 0, 6.283); c.fill(); c.strokeStyle = sets[2]; c.lineWidth = 8; c.beginPath(); c.moveTo(0, 110); c.bezierCurveTo(30, 70, 60, 130, 96, 90); c.stroke(); c.fillStyle = sets[3]; c.fillRect(20, 96, 10, 10); }
    else { for (let i = 0; i < 5; i++) { c.fillStyle = sets[1 + (i % 3)]; c.fillRect(0, i * 26, w, 18); } c.fillStyle = '#264653'; c.beginPath(); c.moveTo(48, 20); c.lineTo(86, 110); c.lineTo(10, 110); c.fill(); }
  });
  const m = new THREE.MeshBasicMaterial({ map: t });
  SCREEN_MAT.set(k, m);
  return m;
}
// 鏡(ロビー: 暖かい光が映った鏡)
let LOBBY_MIRROR = null;
function lobbyMirrorMaterial() {
  if (!LOBBY_MIRROR) LOBBY_MIRROR = new THREE.MeshBasicMaterial({ map: texture('mirror:lobby', 64, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#6a5440'); g.addColorStop(0.35, '#c9b08a'); g.addColorStop(0.42, '#fff4dc'); g.addColorStop(0.5, '#b89c74'); g.addColorStop(1, '#3a2c22');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,236,190,' + (0.4 + Math.random() * 0.5) + ')'; c.beginPath(); c.arc(Math.random() * w, Math.random() * h * 0.5, 1 + Math.random() * 2.5, 0, 6.283); c.fill(); }
  }) });
  return LOBBY_MIRROR;
}
// 花火の箱(木の箱+色の帯+「火」の字のかわりの星)
const FWBOX_MAT = new Map();
function fireworkBoxMaterial(color) {
  if (FWBOX_MAT.has(color)) return FWBOX_MAT.get(color);
  const m = new THREE.MeshLambertMaterial({ map: texture('fwbox:' + color, 64, 64, (c, w, h) => {
    c.fillStyle = '#b8874f'; c.fillRect(0, 0, w, h); c.fillStyle = '#9a6d3c'; for (let y = 0; y < h; y += 13) c.fillRect(0, y, w, 2);
    c.fillStyle = color; c.fillRect(0, 22, w, 20);
    c.fillStyle = '#fff6d0'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 4 : 9; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } c.fill();
    c.fillStyle = '#6b4a28'; c.fillRect(0, 0, 3, h); c.fillRect(w - 3, 0, 3, h);
  }) });
  FWBOX_MAT.set(color, m);
  return m;
}
// 車の材質(車だけ MeshStandardMaterial で光沢)
const CAR_MAT = new Map();
export function carMaterial(color, kind) {
  const key = color + ':' + (kind || 'paint');
  let m = CAR_MAT.get(key);
  if (m) return m;
  if (kind === 'glass') m = new THREE.MeshStandardMaterial({ color: '#1b2430', metalness: 0.3, roughness: 0.08, emissive: '#0a1220' });
  else if (kind === 'head') m = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6d8', emissiveIntensity: 1, roughness: 0.2 });
  else if (kind === 'tail') m = new THREE.MeshStandardMaterial({ color: '#ff3030', emissive: '#ff1a1a', emissiveIntensity: 0.9, roughness: 0.2 });
  else if (kind === 'tire') m = new THREE.MeshStandardMaterial({ color: '#16161a', roughness: 0.9, metalness: 0 });
  else if (kind === 'wheel') m = new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.25, metalness: 0.7 });
  else if (kind === 'inner') m = new THREE.MeshStandardMaterial({ color: '#141418', roughness: 0.8 });
  else if (kind === 'wreck') m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.45), metalness: 0.4, roughness: 0.7 });
  else if (kind === 'chrome') m = new THREE.MeshStandardMaterial({ color: '#dfe3ea', roughness: 0.15, metalness: 0.85, emissive: '#2a2c30' });
  else m = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.2, emissive: new THREE.Color(color).multiplyScalar(0.12) });   // つやを強めに(高級車らしく)
  CAR_MAT.set(key, m);
  return m;
}
// 車の形の表(1台 = 21部品)。長さは z(前 = +z)
//   nose: 鼻先の高さ(ボディの高さに対して。低いほど くさび形)、noseL: 鼻先の斜めの長さ。スポーツカーは低く・広く・くさび形(高級車らしく)
const CAR_TYPES = {
  sports: { L: 4.5, W: 2.0, clr: 0.13, bh: 0.42, ch: 0.36, cl: 1.3, cz: -0.45, wr: 0.34, roof: 0.82, run: 0.7, runR: 0.5, nose: 0.45, noseL: 1.1, spoiler: true },
  sedan:  { L: 4.9, W: 1.86, clr: 0.16, bh: 0.55, ch: 0.48, cl: 1.9, cz: -0.4, wr: 0.36, roof: 0.86, run: 0.55, runR: 0.42, nose: 0.7, noseL: 0.7 },
  suv:    { L: 4.7, W: 1.98, clr: 0.28, bh: 0.78, ch: 0.7, cl: 2.7, cz: -0.45, wr: 0.40, roof: 0.92, run: 0.3, runR: 0.08, nose: 0.82, noseL: 0.45 },
};
// 車の胴の形: 横から見た形(くさび形の鼻先・後ろの角を落とす)を 幅いっぱいに押し出す。角は丸める(bevel)。種類ごとに 1つ作って使い回す
const CAR_GEO = new Map();
function carShellGeo(type) {
  if (CAR_GEO.has(type)) return CAR_GEO.get(type);
  const T = CAR_TYPES[type] || CAR_TYPES.sports, L = T.L, y0 = T.clr, y1 = T.clr + T.bh, b = 0.05;
  const s = new THREE.Shape();   // x = 車の前後(前が +)、y = 高さ
  s.moveTo(-L / 2 + 0.05, y0 + 0.04);
  s.lineTo(L / 2 - 0.2, y0 + 0.02);
  s.lineTo(L / 2, y0 + T.bh * 0.32);
  s.lineTo(L / 2 - 0.12, y0 + T.bh * T.nose);
  s.lineTo(L / 2 - T.noseL, y1);
  s.lineTo(-L / 2 + 0.35, y1);
  s.lineTo(-L / 2, y1 - T.bh * 0.25);
  s.lineTo(-L / 2, y0 + 0.12);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: T.W - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 2 });
  geo.translate(0, 0, -(T.W - b * 2) / 2); geo.rotateY(-Math.PI / 2);
  // 窓のある部屋(前後が斜め。前・後ろの窓と同じ角度)
  const c = new THREE.Shape(), cf = T.cz + T.cl / 2, cb = T.cz - T.cl / 2;
  c.moveTo(cb - T.runR, 0); c.lineTo(cf + T.run, 0); c.lineTo(cf, T.ch); c.lineTo(cb, T.ch); c.closePath();
  const cab = new THREE.ExtrudeGeometry(c, { depth: T.W * 0.84, bevelEnabled: false });
  cab.translate(0, y1, -T.W * 0.42); cab.rotateY(-Math.PI / 2);
  const out = { shell: geo, cabin: cab };
  CAR_GEO.set(type, out);
  return out;
}
Object.assign(PARTS, {
  // ---------- ロビー ----------
  // 大シャンデリア: 輪 3段+しずく 60 を 2メッシュに。3発で鎖が切れて落ちる。半径 1.6m を全部巻きこむ
  chandelier: { size: [2.4, 1.5, 2.4], mat: 'lamp', color: '#d9b24a', hp: 3, pts: 300, drop: { damage: 99, radius: 1.6 }, debris: { count: [110, 120], shape: 'shard' },
    build(g, s, c, spec) {
      const { rings, drops } = chandelierGeos();
      const r = new THREE.Mesh(rings, material(c, GOLD_E)); r.scale.set(s[0], s[1], s[2]); r.userData.tag = 'body'; g.add(r);
      const d = new THREE.Mesh(drops, material('#fff6dc', { emissive: '#ffe2a0', emissiveIntensity: 0.95 })); d.scale.set(s[0], s[1], s[2]); d.userData.tag = 'bulb'; g.add(d);
      const ch = spec.chain != null ? spec.chain : 1.0;
      cy(g, material('#8a6a20'), 0.02, ch, 0, s[1] * 0.98 + ch / 2, 0, 8, 'chain');
    } },
  // 石の柱: 6発(ひび → 欠け → 崩れて近くを巻きこむ)。1発ごとに飾りが欠ける
  pillar: { size: [0.7, 5.5, 0.7], mat: 'stone', color: '#e9e1d2', hp: 6, pts: 200, noShrink: true, crumble: { radius: 1.3, damage: 1 }, debris: { count: [18, 22], shape: 'chunk', size: 0.2 },
    build(g, s, c) {
      const m = material(c), d = material(c, { dark: 0.85 });
      cy(g, m, s[0] * 0.42, s[1] - 0.6, 0, 0.3 + (s[1] - 0.6) / 2, 0, 16, 'body');
      bx(g, d, s[0] * 1.25, 0.3, s[2] * 1.25, 0, 0.15, 0, 'chip');
      bx(g, d, s[0] * 1.25, 0.3, s[2] * 1.25, 0, s[1] - 0.15, 0, 'chip');
      cy(g, material('#d9b24a', GOLD_E), s[0] * 0.46, 0.08, 0, s[1] * 0.35, 0, 16, 'chip');
      cy(g, material('#d9b24a', GOLD_E), s[0] * 0.46, 0.08, 0, s[1] * 0.7, 0, 16, 'chip');
    } },
  // 大階段 = 石の段 8 + 真ちゅうの手すり 2 + 親柱 2
  stairs: { size: [3.2, 1.76, 2.8], mat: 'stone', color: '#d9d0c0',
    expand(spec) {
      const [x, , z] = spec.pos, s = spec.size || [3.2, 1.76, 2.8], n = spec.steps || 8, rise = s[1] / n, dep = s[2] / n, c = spec.color || '#d9d0c0', grp = spec.group;
      const out = [];
      for (let i = 0; i < n; i++) out.push({ kind: 'stairStep', pos: [x, 0, z - i * dep], size: [s[0], rise * (i + 1), dep], color: i % 2 ? c : '#cfc5b3', group: grp });
      const ang = Math.atan2(s[1], s[2]), L = Math.hypot(s[1], s[2]);
      for (const sx of [-1, 1]) {
        out.push({ kind: 'rail', pos: [x + sx * (s[0] / 2 - 0.08), 0.9, z + dep / 2], size: [0.06, L, 0.06], color: '#d9b24a', rot: [-(Math.PI / 2 - ang), 0, 0], pts: 30, noFoot: true, group: grp });
        out.push({ kind: 'rail', pos: [x + sx * (s[0] / 2 - 0.08), 0, z + dep / 2], size: [0.1, 1.0, 0.1], color: '#d9b24a', pts: 30, group: grp });
      }
      return out;
    }, build() {} },
  stairStep: { size: [3.0, 0.22, 0.35], mat: 'stone', color: '#d9d0c0', hp: 2, pts: 40, noShrink: true, debris: { count: [8, 12], shape: 'chunk' },
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  sofa:   { size: [1.8, 0.85, 0.85], mat: 'soft', color: '#7a2030', hp: 3, pts: 60, debris: { count: [8, 10], shape: 'shard' },
    build(g, s, c) {
      const m = material(c), d = material(c, { dark: 0.8 });
      bx(g, m, s[0], 0.42, s[2], 0, 0.21 + 0.06, 0, 'body');
      bx(g, d, s[0], s[1] - 0.06, 0.2, 0, (s[1] - 0.06) / 2 + 0.06, -s[2] / 2 + 0.1, 'back');
      bx(g, d, 0.18, 0.62, s[2], -s[0] / 2 + 0.09, 0.37, 0, 'arm'); bx(g, d, 0.18, 0.62, s[2], s[0] / 2 - 0.09, 0.37, 0, 'arm');
    } },
  // 鏡(大きいガラス。割れると暖かい光の映りこみが消える)
  mirror: { size: [1.3, 2.4, 0.05], mat: 'glass', color: '#e8dcc0', pts: 40, debris: { count: [24, 30], shape: 'shard' },
    build(g, s) { bx(g, lobbyMirrorMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'glass'); } },
  glassTable: { size: [1.2, 0.42, 0.7], mat: 'glass', color: '#cfe8ff', pts: 30,
    build(g, s) { bx(g, glassMaterial(), s[0], 0.03, s[2], 0, s[1] - 0.015, 0, 'top'); const m = material('#d9b24a', GOLD_E); bx(g, m, s[0] * 0.9, 0.03, 0.04, 0, 0.05, 0); bx(g, m, 0.04, s[1], s[2] * 0.8, -s[0] * 0.42, s[1] / 2, 0); bx(g, m, 0.04, s[1], s[2] * 0.8, s[0] * 0.42, s[1] / 2, 0); } },
  bell:   { size: [0.14, 0.12, 0.14], mat: 'metal', color: '#d9b24a', hp: 1, pts: 20, sound: 'bell', debris: { count: [3, 4], shape: 'chunk' },
    build(g, s, c) { mesh(g, 'sphere', material(c, GOLD_E), s[0], s[1] * 1.4, s[2], 0, s[1] * 0.3, 0, 'body'); cy(g, material('#3a2a1a'), s[0] * 0.6, 0.02, 0, 0.01, 0, 8); } },
  tableLamp: { size: [0.3, 0.6, 0.3], mat: 'glass', color: '#fff0c8', pts: 30,
    build(g, s, c) { cy(g, material('#d9b24a', GOLD_E), 0.03, s[1] * 0.55, 0, s[1] * 0.275, 0, 8); cy(g, material('#d9b24a', GOLD_E), s[0] * 0.3, 0.03, 0, 0.015, 0, 16); mesh(g, 'cone16', material(c, { emissive: '#ffd890', emissiveIntensity: 0.9 }), s[0], s[1] * 0.45, s[2], 0, s[1] * 0.75, 0, 'glass').rotation.x = Math.PI; } },
  // ---------- 美術館 ----------
  pedestal: { size: [0.9, 1.0, 0.9], mat: 'stone', color: '#f0ede6', hp: 2, pts: 60, noShrink: true,
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); bx(g, material(c, { dark: 0.9 }), s[0] * 1.08, 0.08, s[2] * 1.08, 0, s[1] - 0.04, 0, 'chip'); } },
  // 大きな石の球: 3発で台から転がり落ちて、進んだ先の物を倒す(roll.after)
  statueBall: { size: [1.2, 1.2, 1.2], mat: 'roll', color: '#a8a39a', hp: 6, pts: 150, roll: { speed: 5.5, dir: [0.12, 0, -1], hitPad: 0.15, after: 3, off: true }, debris: { count: [18, 24], shape: 'chunk', size: 0.22 },
    build(g, s, c) { mesh(g, 'sphere', material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  // 積み木の彫刻 = 石の立方体 5(stack)
  statueCubes: { size: [0.9, 2.6, 0.9], mat: 'stone', color: '#b9b4aa',
    expand(spec) {
      const [x, , z] = spec.pos, st = spec.id || 'cubes', cols = ['#d8d2c6', '#b4ac9e', '#e6e0d4', '#c2baac', '#ddd6c8'];
      const sz = [0.7, 0.6, 0.55, 0.45, 0.38], out = [];
      let y = 0;
      sz.forEach((w, i) => { out.push({ kind: 'stoneCube', pos: [x + (i % 2 ? 0.07 : -0.05), y, z + (i % 3 - 1) * 0.04], size: [w, w, w], rot: [0, i * 0.45, i % 2 ? 0.06 : -0.05], color: cols[i], stack: st, group: spec.group }); y += w * 0.98; });
      return out;
    }, build() {} },
  stoneCube: { size: [0.5, 0.5, 0.5], mat: 'stone', color: '#b9b4aa', hp: 2, pts: 60,
    build(g, s, c) { bx(g, material(c, { flat: true }), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  // 金属のらせん: 中心の柱+板 12 枚。撃つたび板が外れる
  spiral: { size: [0.9, 3.0, 0.9], mat: 'metal', color: '#c8ccd4', hp: 4, pts: 120,
    build(g, s, c) {
      const m = material(c), d = material(c, { dark: 0.8 });
      cy(g, d, 0.05, s[1], 0, s[1] / 2, 0, 8, 'body');
      for (let i = 0; i < 12; i++) { const a = i * 0.62, y = 0.2 + i * (s[1] - 0.4) / 11; const p = bx(g, i % 2 ? m : d, s[0] * 0.5, 0.05, 0.16, Math.cos(a) * s[0] * 0.25, y, Math.sin(a) * s[0] * 0.25, 'part'); p.rotation.y = -a; }
    } },
  ring:   { size: [1.4, 1.5, 0.16], mat: 'metal', color: '#c0c4cc', hp: 3, pts: 100,
    build(g, s, c) { const r = new THREE.Mesh(TORUS_FAT, material(c)); r.scale.set(s[0], s[0], s[0]); r.position.y = s[1] - s[0] / 2; r.userData.tag = 'body'; g.add(r); bx(g, material('#55555f'), s[0] * 0.35, 0.08, 0.3, 0, 0.04, 0, 'base'); } },
  // 吊りモビール(棒と丸 7)。1発で落ちる
  mobile: { size: [1.6, 1.0, 1.6], mat: 'metal', color: '#c8ccd4', hp: 1, pts: 80, drop: { damage: 2, radius: 1.0 },
    build(g, s, c, spec) {
      const geo = mergeParts('mobile', [
        { geo: GEO.box, p: [0, 0.95, 0], s: [1.0, 0.025, 0.025] }, { geo: GEO.box, p: [-0.5, 0.75, 0], s: [0.01, 0.4, 0.01] }, { geo: GEO.box, p: [0.5, 0.75, 0], s: [0.01, 0.4, 0.01] },
        { geo: GEO.box, p: [-0.5, 0.55, 0], r: [0, 1.2, 0], s: [0.6, 0.02, 0.02] }, { geo: GEO.box, p: [0.5, 0.55, 0], r: [0, -0.7, 0], s: [0.6, 0.02, 0.02] },
        { geo: GEO.sphere, p: [-0.62, 0.36, -0.26], s: [0.14, 0.14, 0.14] }, { geo: GEO.sphere, p: [-0.38, 0.3, 0.27], s: [0.18, 0.18, 0.18] },
        { geo: GEO.sphere, p: [0.66, 0.4, 0.2], s: [0.12, 0.12, 0.12] }, { geo: GEO.sphere, p: [0.34, 0.25, -0.2], s: [0.2, 0.2, 0.2] },
        { geo: GEO.sphere, p: [0, 0.12, 0], s: [0.24, 0.24, 0.24] }, { geo: GEO.box, p: [0, 0.5, 0], s: [0.01, 0.75, 0.01] }, { geo: GEO.sphere, p: [0.05, 0.7, 0.1], s: [0.1, 0.1, 0.1] },
      ]);
      const m = new THREE.Mesh(geo, material(c)); m.scale.set(s[0], s[1], s[2]); m.userData.tag = 'body'; g.add(m);
      const ch = spec.chain != null ? spec.chain : 1.2; cy(g, material('#55555f'), 0.006, ch, 0, s[1] * 0.95 + ch / 2, 0, 8, 'chain');
    } },
  // ガラスのプリズムの塔のひとつ(色ガラス)。stack で積む
  prism:  { size: [0.5, 0.45, 0.5], mat: 'glass', color: '#9ad6ff', pts: 20,
    build(g, s, c) { const p = mesh(g, 'cyl8', tintedGlass(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); p.rotation.y = 0.3; } },
  painting: { size: [1.0, 1.3, 0.06], mat: 'wood', color: '#5a3a20', hp: 2, pts: 40, debris: { count: [8, 12], shape: 'splinter' },
    build(g, s, c, spec) {
      bx(g, material(c), s[0], s[1], s[2] * 0.6, 0, s[1] / 2, 0, 'frame');
      mesh(g, 'plane', paintingMaterial(spec.art || 0), s[0] * 0.84, s[1] * 0.86, 1, 0, s[1] / 2, s[2] * 0.31, 'canvas');
      mesh(g, 'plane', glassMaterial(), s[0] * 0.86, s[1] * 0.88, 1, 0, s[1] / 2, s[2] * 0.36, 'glass');
    } },
  sculpture: { size: [0.25, 0.4, 0.25], mat: 'stone', color: '#d6d0c4', hp: 1, pts: 30,
    build(g, s, c, spec) { const sh = spec.shape || 'sphere'; if (sh === 'cone') mesh(g, 'cone16', material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body').rotation.x = Math.PI; else if (sh === 'box') bx(g, material(c, { flat: true }), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body').rotation.y = 0.6; else mesh(g, 'sphere', material(c, { flat: true }), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  // 天窓: 割れるとガラスが真下に降って、下の物に 2ダメージ(rain)
  skylight: { size: [1.3, 0.05, 1.3], mat: 'glass', color: '#dff4ff', pts: 30, rain: { damage: 1, radius: 0.9, delay: 0.45 }, debris: { count: [20, 24], shape: 'shard' },
    build(g, s) { bx(g, glassMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'glass'); } },
  // ---------- ショールーム ----------
  turntable: { size: [3.2, 0.12, 3.2], mat: 'metal', color: '#2a2a30', hp: 4, pts: 100, noSquash: true,
    build(g, s, c) { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 16, 'body'); cy(g, material('#c8ccd4'), s[0] / 2 + 0.03, 0.05, 0, s[1] * 0.45, 0, 16, 'rim'); cy(g, material('#ff3040', { emissive: '#ff1020', emissiveIntensity: 0.9 }), s[0] / 2 + 0.04, 0.02, 0, 0.02, 0, 16, 'led'); } },
  trophy: { size: [0.22, 0.45, 0.22], mat: 'metal', color: '#e8c25a', hp: 1, pts: 40, sound: 'bell', debris: { count: [4, 6], shape: 'chunk' },
    build(g, s, c) { const m = material(c, GOLD_E); cy(g, m, s[0] * 0.25, s[1] * 0.5, 0, s[1] * 0.25, 0, 8, 'base'); mesh(g, 'cone16', m, s[0], s[1] * 0.5, s[2], 0, s[1] * 0.75, 0, 'body'); } },
  // 車の部品(car が展開する)。pos は台(root)の中の位置
  carBody:  { size: [1.9, 1.0, 4.3], mat: 'metal', color: '#d0021b', hp: 6, pts: 100, noSquash: true, sound: 'carBody', debris: { count: [8, 12], shape: 'chunk', size: 0.16 },
    build(g, s, c, spec) {
      const T = CAR_TYPES[spec.carType] || CAR_TYPES.sports, paint = carMaterial(c), G = carShellGeo(spec.carType || 'sports');
      const sh = new THREE.Mesh(G.shell, paint); sh.userData.tag = 'body'; g.add(sh);   // くさび形の胴(角は丸い)
      const cab = new THREE.Mesh(G.cabin, carMaterial(c, 'inner')); cab.userData.tag = 'body'; g.add(cab);
      bx(g, paint, T.W * T.roof, 0.05, T.cl * 0.8, 0, T.clr + T.bh + T.ch + 0.02, T.cz - T.cl * 0.03, 'roof');
      bx(g, carMaterial('#ccc', 'chrome'), 0.04, 0.035, T.L * 0.8, T.W / 2 + 0.01, T.clr + T.bh * 0.55, 0, 'bumper');   // 横の銀の線(右)
      bx(g, carMaterial('#ccc', 'chrome'), 0.04, 0.035, T.L * 0.8, -T.W / 2 - 0.01, T.clr + T.bh * 0.55, 0, 'bumper');  // 横の銀の線(左)
      if (T.spoiler) { bx(g, paint, T.W * 0.86, 0.04, 0.3, 0, T.clr + T.bh + 0.2, -T.L / 2 + 0.28, 'roof'); bx(g, material('#1a1a1e'), 0.5, 0.2, 0.06, 0, T.clr + T.bh + 0.08, -T.L / 2 + 0.3, 'bumper'); }   // 後ろの小さな羽
    } },
  carPanel: { size: [1.6, 0.05, 1.0], mat: 'metal', color: '#d0021b', hp: 3, pts: 40, noSquash: true, sound: 'carBody', debris: { count: [5, 8], shape: 'chunk', size: 0.14 },
    build(g, s, c) { bx(g, carMaterial(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  carGlass: { size: [1.4, 0.5, 0.03], mat: 'glass', color: '#1b2430', pts: 20, debris: { count: [14, 18], shape: 'shard' },
    build(g, s) { bx(g, carMaterial('#1b2430', 'glass'), s[0], s[1], s[2], 0, s[1] / 2, 0, 'glass'); } },
  carLight: { size: [0.3, 0.12, 0.05], mat: 'glass', color: '#ffffff', pts: 20, debris: { count: [6, 8], shape: 'shard' },
    build(g, s, c, spec) { bx(g, carMaterial('#fff', spec.tail ? 'tail' : 'head'), s[0], s[1], s[2], 0, s[1] / 2, 0, 'glass'); } },
  carMirror:{ size: [0.2, 0.12, 0.1], mat: 'glass', color: '#1a1a1e', pts: 20, debris: { count: [5, 6], shape: 'shard' },
    build(g, s, c, spec) { bx(g, carMaterial(spec.paint || '#222'), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  carTire:  { size: [0.26, 0.66, 0.66], mat: 'soft', color: '#16161a', hp: 2, pts: 30, sound: 'tirePop', debris: { count: [6, 8], shape: 'chunk' },
    build(g, s) { const t = cy(g, carMaterial('#16161a', 'tire'), s[1] / 2, s[0], 0, s[1] / 2, 0, 16, 'body'); t.rotation.z = Math.PI / 2; const w = cy(g, carMaterial('#ccc', 'wheel'), s[1] * 0.3, s[0] * 1.04, 0, s[1] / 2, 0, 8, 'wheel'); w.rotation.z = Math.PI / 2; } },
  // 車 1台 = 21部品(world.js の _addCar が組み立てる)。carType: 'sports' 'sedan' 'suv'
  car: { size: [1.9, 1.4, 4.3], mat: 'metal', color: '#d0021b', isCar: true, build() {},
    carParts(spec) {
      const T = CAR_TYPES[spec.carType] || CAR_TYPES.sports, c = spec.color || '#d0021b', id = spec.id || 'car';
      const W = T.W, L = T.L, top = T.clr + T.bh, cf = T.cz + T.cl / 2, cb = T.cz - T.cl / 2, sideZ = (cf + cb) / 2;
      const P = [];
      P.push({ id: id + 'Body', kind: 'carBody', pos: [0, 0, 0], size: [W, top + T.ch, L], color: c, carType: spec.carType, part: 'body' });
      const hoodL = L / 2 - cf - T.run - 0.05, trunkL = cb - T.runR + L / 2 - 0.05;
      // ボンネット: 窓の前から鼻先まで、胴の斜めに合わせて傾ける
      const hz0 = cf + T.run + 0.02, hz1 = L / 2 - T.noseL, nY = T.clr + T.bh * T.nose, hz2 = L / 2 - 0.12;
      const flat = Math.max(0.05, hz1 - hz0), slopeL = Math.hypot(hz2 - hz1, top - nY), ang = Math.atan2(top - nY, hz2 - hz1);
      P.push({ id: id + 'Hood', kind: 'carPanel', pos: [0, top, hz0 + flat / 2], size: [W * 0.9, 0.05, flat + 0.02], color: c, part: 'hood' });
      P.push({ id: id + 'Nose', kind: 'carPanel', pos: [0, (top + nY) / 2 - 0.01, (hz1 + hz2) / 2], size: [W * 0.9, 0.05, slopeL], rot: [ang, 0, 0], color: c, hp: 2, part: 'hood' });
      void hoodL;
      P.push({ id: id + 'Trunk', kind: 'carPanel', pos: [0, top, cb - T.runR - trunkL / 2 - 0.02], size: [W * 0.92, 0.05, trunkL], color: c, hp: 2, part: 'trunk' });
      for (const sx of [-1, 1]) P.push({ id: id + 'Door' + sx, kind: 'carPanel', pos: [sx * (W / 2 + 0.02), T.clr + 0.08, sideZ + 0.15], size: [0.05, T.bh * 0.82, T.cl * 0.62], color: c, part: 'door' });
      // 窓 6: 前・後ろ・左右 2枚ずつ
      const wy = top + 0.04, wh = T.ch * 0.8;
      // 前の窓・後ろの窓は 斜め(流れる形に見えるように)
      P.push({ kind: 'carGlass', pos: [0, top, cf + T.run], size: [W * 0.82, Math.hypot(T.run, T.ch), 0.03], rot: [-Math.atan2(T.run, T.ch), 0, 0], part: 'glass' });
      P.push({ kind: 'carGlass', pos: [0, top, cb - T.runR], size: [W * 0.8, Math.hypot(T.runR, T.ch), 0.03], rot: [Math.atan2(T.runR, T.ch), 0, 0], part: 'glass' });
      for (const sx of [-1, 1]) for (const k of [0, 1]) P.push({ kind: 'carGlass', pos: [sx * (W * 0.42 + 0.02), wy, cb + T.cl * (k ? 0.73 : 0.26)], size: [0.03, wh * 0.85, T.cl * 0.44], part: 'glass' });
      // ライト 4・ミラー 2
      for (const sx of [-1, 1]) {
        P.push({ kind: 'carLight', pos: [sx * W * 0.3, T.clr + T.bh * 0.36, L / 2 - 0.03], size: [W * 0.3, 0.06, 0.05], rot: [0, -sx * 0.12, 0], part: 'glass' });   // 細長く光るライト
        P.push({ kind: 'carLight', pos: [sx * W * 0.3, T.clr + T.bh * 0.62, -L / 2 - 0.01], size: [W * 0.32, 0.06, 0.05], tail: true, part: 'glass' });
        P.push({ kind: 'carMirror', pos: [sx * (W / 2 + 0.12), top + 0.02, cf - 0.15], paint: c, part: 'glass' });
      }
      // タイヤ 4
      const tz = L / 2 - T.wr * 2.1;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push({ id: id + 'Tire' + sx + sz, kind: 'carTire', pos: [sx * (W / 2 - 0.08), 0, sz * tz], size: [0.26, T.wr * 2, T.wr * 2], part: 'tire', corner: [sx, sz] });
      return P;
    } },
  // ---------- 花火工場 ----------
  fireworkBox: { size: [0.5, 0.5, 0.5], mat: 'firework', color: '#e74c3c', hp: 2, pts: 100, firework: 'box', ignite: { radius: 1.2, chance: 0.22 },
    build(g, s, c) { bx(g, fireworkBoxMaterial(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
  rocket: { size: [0.05, 0.7, 0.05], mat: 'firework', color: '#e74c3c', hp: 1, pts: 30, firework: 'rocket', debris: { count: [2, 3], shape: 'splinter' },
    build(g, s, c, spec) { const m = cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 8, 'body'); if (spec.lean) { g.rotation.z = spec.lean; } void m; } },
  // 玉(小)・尺玉(big: true)。尺玉は 5発で上がって 画面いっぱいの金の花火
  shell: { size: [0.18, 0.18, 0.18], mat: 'firework', color: '#f1c40f', hp: 1, pts: 40, firework: 'shell', debris: { count: [3, 5], shape: 'chunk' },
    build(g, s, c, spec) {
      mesh(g, 'sphere', material(c, { emissive: c, emissiveIntensity: spec.big ? 0.25 : 0.15 }), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body');
      if (spec.big) { cy(g, material('#8a5a20'), s[0] * 0.52, 0.06, 0, s[1] * 0.5, 0, 16, 'band'); cy(g, material('#8a5a20'), 0.04, 0.3, 0, s[1] + 0.12, 0, 8, 'fuse'); }
    } },
  lantern: { size: [0.42, 0.55, 0.42], mat: 'soft', color: '#ff8a3a', hp: 1, pts: 30, debris: { count: [8, 10], shape: 'shard' },
    build(g, s, c, spec) {
      cy(g, material(c, { emissive: '#ff7a20', emissiveIntensity: 0.85 }), s[0] / 2, s[1] * 0.8, 0, s[1] * 0.5, 0, 16, 'bulb');
      cy(g, material('#2a1a10'), s[0] * 0.35, 0.05, 0, s[1] * 0.925, 0, 8); cy(g, material('#2a1a10'), s[0] * 0.35, 0.05, 0, s[1] * 0.075, 0, 8);
      const ch = spec.chain != null ? spec.chain : 0.5; cy(g, material('#3a3a40'), 0.006, ch, 0, s[1] + ch / 2, 0, 8, 'chain');
    } },
  plankBlock: { size: [0.5, 0.5, 0.12], mat: 'wall', color: '#8a6038', hp: 1, pts: 5, sound: 'wood',
    build(g, s, c) { bx(g, material(c, { flat: true }), s[0] * 0.98, s[1] * 0.94, s[2], 0, s[1] / 2, 0); } },
});
PARTS.plank = { size: [3.5, 2.0, 0.12], mat: 'wall', color: '#8a6038', grid: [7, 4, 1], collapseAt: 0.6, isWall: true, block: 'plankBlock', build() {} };

export const Parts = {
  defaults(kind) { return PARTS[kind] || PARTS.box; },
  has(kind) { return !!PARTS[kind]; },
  // 部品を作る。返り値 { group, size }。group の位置は呼ぶ側が決める(pos = 底の中心)
  make(kind, spec) {
    if (!PARTS[kind]) warnKind(kind);   // ステージのデータが先に書かれても落ちない(箱で代用)
    const def = PARTS[kind] || PARTS.box;
    const size = spec.size || def.size;
    const color = spec.color || def.color;
    const g = new THREE.Group();
    def.build(g, size, color, spec);
    return { group: g, size, color, def };
  },
  material, glassMaterial, texture, shadowTexture, setGlassAlpha, carMaterial,
};
