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
  spot:   { size: [0.26, 0.4, 0.26], mat: 'lamp', color: '#2a2a30', hp: 1, pts: 50, drop: { damage: 6, radius: 0.9 },
    build(g, s, c, spec) {
      const ch = spec.chain != null ? spec.chain : 0.25;
      cy(g, material('#55555f'), 0.015, ch, 0, s[1] + ch / 2, 0, 8, 'chain'); bx(g, material('#55555f'), s[0] * 1.2, 0.03, 0.03, 0, s[1] - 0.02, 0);
      const can = cy(g, material(c), s[0] / 2, s[1] * 0.75, 0, s[1] * 0.5, 0, 16, 'body'); can.rotation.x = 0.55;
      const lens = cy(g, material('#fff6c8', { emissive: '#ffe8a0', emissiveIntensity: 1 }), s[0] * 0.44, 0.02, 0, s[1] * 0.5 - s[1] * 0.37 * Math.cos(0.55), s[1] * 0.37 * Math.sin(0.55), 16, 'bulb'); lens.rotation.x = 0.55;
    } },
  rail:   { size: [0.04, 1.2, 0.04], mat: 'metal', color: '#9a9aa4', hp: 2, pts: 20,
    build(g, s, c, spec) { if (spec.flat) { const m = cy(g, material(c), s[1] / 2, s[0], 0, s[1] / 2, 0, 8, 'body'); m.rotation.z = Math.PI / 2; } else { cy(g, material(c), s[0] / 2, s[1], 0, s[1] / 2, 0, 8, 'body'); cy(g, material('#55555f'), s[0] * 2.5, 0.02, 0, 0.01, 0, 8); } } },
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
  ledBar: { size: [2.4, 0.05, 0.08], mat: 'lamp', color: '#9a9aa4', hp: 1, pts: 60, drop: { damage: 6, radius: 1.3 },
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] * 0.75, 0); bx(g, material('#ffffff', { emissive: '#dff4ff', emissiveIntensity: 1 }), s[0] * 0.98, s[1] * 0.5, s[2] * 0.7, 0, s[1] * 0.25, 0, 'tube'); } },
  speaker:{ size: [0.4, 1.2, 0.35], mat: 'wood', color: '#1e1c1a', hp: 3, pts: 60,
    build(g, s, c) { bx(g, material(c), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); mesh(g, 'plane', grille(), s[0] * 0.86, s[1] * 0.92, 1, 0, s[1] / 2, s[2] / 2 + 0.002, 'grille'); } },
  phone:  { size: [0.07, 0.14, 0.012], mat: 'metal', color: '#1c1c24', hp: 1, pts: 10, debris: { count: [3, 4], shape: 'shard' },
    build(g, s, c, spec) { const st = spec.stand || 0; const b = bx(g, material(c), s[0], s[1], s[2], 0, st + s[1] / 2, 0, 'body'); b.rotation.x = -0.25; const sc = bx(g, material(spec.screenColor || '#5ee0ff', { emissive: spec.screenColor || '#2a9ad0', emissiveIntensity: 0.9 }), s[0] * 0.85, s[1] * 0.9, 0.004, 0, st + s[1] / 2 + 0.002, s[2] / 2 + 0.002, 'glass'); sc.rotation.x = -0.25; sc.position.z += 0.014; } },
  // ガラスの陳列ケース = 土台(飾り)+ 4面のガラス。中の物はステージが置く
  glassCase:{ size: [1.0, 1.5, 0.6], mat: 'glass', color: '#2a2a33',
    expand(spec) {
      const [x, , z] = spec.pos, s = spec.size || [1.0, 1.5, 0.6], base = spec.base != null ? spec.base : 0.3, grp = spec.group || 'cases', gh = s[1] - base;
      const out = [{ kind: 'decor', shape: 'box', pos: [x, 0, z], size: [s[0], base, s[2]], color: spec.color || '#2a2a33' }];
      for (const [dx, dz] of [[-s[0] / 2, -s[2] / 2], [s[0] / 2, -s[2] / 2], [-s[0] / 2, s[2] / 2], [s[0] / 2, s[2] / 2]]) out.push({ kind: 'decor', shape: 'box', pos: [x + dx, base, z + dz], size: [0.03, gh, 0.03], color: spec.color || '#2a2a33' });
      out.push({ kind: 'glassPane', pos: [x, base, z + s[2] / 2], size: [s[0], gh, 0.03], pts: 20, group: grp });
      out.push({ kind: 'glassPane', pos: [x, base, z - s[2] / 2], size: [s[0], gh, 0.03], pts: 20, group: grp });
      out.push({ kind: 'glassPane', pos: [x - s[0] / 2, base, z], size: [s[2], gh, 0.03], pts: 20, group: grp, rot: [0, Math.PI / 2, 0] });
      out.push({ kind: 'glassPane', pos: [x + s[0] / 2, base, z], size: [s[2], gh, 0.03], pts: 20, group: grp, rot: [0, Math.PI / 2, 0] });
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
  pin:    { size: [0.1, 0.38, 0.1], mat: 'wood', color: '#f7f7f2', hp: 1, pts: 30, sound: 'pin', spark: { chance: 0.6, radius: 0.36, delay: 0.08 }, debris: { count: [3, 5], shape: 'chunk' },
    build(g, s) { cy(g, pinMaterial(), s[0] / 2, s[1], 0, s[1] / 2, 0, 16, 'body'); } },
  // ネオン看板: text の文字を管で描く。hp = 文字数。1発ごとに1文字消える(main が 'chip' で消す)
  neon:   { size: [2.0, 0.6, 0.1], mat: 'glass', color: '#ff4fd8', hp: 1, pts: 10, sound: 'neonPop', debris: { count: [6, 10], shape: 'shard' },
    build(g, s, c, spec) {
      const text = spec.text || 'GO!', n = text.length, sc = s[1] / 1.4, pitch = sc * 0.85, w = pitch * n;
      bx(g, material('#15121c'), w + sc * 0.4, s[1] + sc * 0.3, 0.04, 0, s[1] / 2, -0.03, 'board');
      const mat = neonMaterial(c);
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(neonLetterGeometry(text[i]), mat); m.scale.set(sc, sc, sc); m.position.set(-w / 2 + pitch * (i + 0.5) - sc * 0.5, 0, 0); m.userData.tag = 'letter'; g.add(m); }
    } },
  mirrorBall:{ size: [0.6, 0.6, 0.6], mat: 'lamp', color: '#c8d0e0', hp: 1, pts: 150, drop: { damage: 6, radius: 0.8 }, spin: 0.6, debris: { count: [40, 40], shape: 'shard' },
    build(g, s, c, spec) { mesh(g, 'sphere', mirrorBallMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); const ch = spec.chain != null ? spec.chain : 0.5; cy(g, material('#55555f'), 0.012, ch, 0, s[1] + ch / 2, 0, 8, 'chain'); } },
  bench:  { size: [1.2, 0.8, 0.45], mat: 'wood', color: '#8a5a2a', hp: 2, pts: 40,
    build(g, s, c) { const m = material(c), leg = material('#3a3a40'); bx(g, m, s[0], 0.06, s[2], 0, 0.42, 0, 'seat'); bx(g, m, s[0], s[1] - 0.5, 0.05, 0, 0.5 + (s[1] - 0.5) / 2, -s[2] / 2 + 0.03, 'back'); bx(g, leg, 0.05, 0.42, s[2] * 0.9, -s[0] / 2 + 0.08, 0.21, 0); bx(g, leg, 0.05, 0.42, s[2] * 0.9, s[0] / 2 - 0.08, 0.21, 0); } },
  laneBoard:{ size: [1.0, 0.03, 3.0], mat: 'wood', color: '#d9a86a', hp: 2, pts: 20, debris: { count: [6, 10], shape: 'splinter' },
    build(g, s) { bx(g, laneMaterial(), s[0], s[1], s[2], 0, s[1] / 2, 0, 'body'); } },
});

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
  material, glassMaterial, texture, shadowTexture, setGlassAlpha,
};
