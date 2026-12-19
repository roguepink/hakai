// 世界(設計書 7 章・1-3・6 章): ステージの設定 → 物の一覧。背景は 1つに結合。当たりは箱(Box3)。擬似影は InstancedMesh 1つ。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG } from './config.js';
import { MATS } from './materials.js';
import { Parts, PARTS, material, texture, shadowTexture, Geo } from './parts.js';
import { Score } from './score.js';
import { Engine } from './engine.js';

const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _pt = new THREE.Vector3();
const _best = new THREE.Vector3(), _wp = new THREE.Vector3();
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _sc = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _scr = {};
const ZERO = new THREE.Vector3(0, 0, 0);
const FLAT_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

// ---------- 背景の模様 ----------
function floorTexture(style) {
  if (style === 'wood') return texture('floor:wood', 256, 256, (c, w, h) => {
    c.fillStyle = '#b98a5a'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { c.fillStyle = y % 64 ? '#a97a4c' : '#c29462'; c.fillRect(0, y, w, 30); c.fillStyle = '#7a5530'; c.fillRect(0, y + 30, w, 2); c.fillRect((y * 37) % w, y, 2, 30); }
  }, [6, 8]);
  if (style === 'tile') return texture('floor:tile', 128, 128, (c, w, h) => {
    c.fillStyle = '#e9e6df'; c.fillRect(0, 0, w, h); c.fillStyle = '#cfc9bd'; c.fillRect(0, 62, w, 4); c.fillRect(62, 0, 4, h);
  }, [12, 16]);
  if (style === 'concrete') return texture('floor:concrete', 128, 128, (c, w, h) => {
    c.fillStyle = '#7d7d82'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = Math.random() < 0.5 ? '#74747a' : '#86868c'; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  }, [6, 8]);
  if (style === 'dark-marble') return texture('floor:marble', 128, 128, (c, w, h) => {
    c.fillStyle = '#23242b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3c3e48'; c.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(Math.random() * w, 0); c.bezierCurveTo(Math.random() * w, h / 3, Math.random() * w, h * 2 / 3, Math.random() * w, h); c.stroke(); }
  }, [6, 8]);
  if (style === 'carpet-red') return texture('floor:carpet-red', 128, 128, (c, w, h) => {
    c.fillStyle = '#7a2228'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) { c.fillStyle = Math.random() < 0.5 ? '#701e24' : '#86282e'; c.fillRect(Math.random() * w | 0, Math.random() * h | 0, 2, 2); }
    c.fillStyle = '#a0383e'; c.fillRect(0, 62, w, 2); c.fillRect(62, 0, 2, h);
  }, [10, 14]);
  // carpet-gray(既定)
  return texture('floor:carpet', 128, 128, (c, w, h) => {
    c.fillStyle = '#6e7079'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) { c.fillStyle = Math.random() < 0.5 ? '#656770' : '#777983'; c.fillRect(Math.random() * w | 0, Math.random() * h | 0, 2, 2); }
    c.fillStyle = '#5c5e66'; c.fillRect(0, 0, w, 1); c.fillRect(0, 0, 1, h);
  }, [12, 16]);
}
function backTexture(style) {
  if (style === 'city-night') return texture('back:city', 512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#060a1c'); g.addColorStop(0.6, '#13203f'); g.addColorStop(1, '#1d2b4e');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { c.fillStyle = '#ffffff'; c.globalAlpha = 0.3 + Math.random() * 0.7; c.fillRect(Math.random() * w, Math.random() * h * 0.4, 1.5, 1.5); }
    c.globalAlpha = 1;
    let x = 0, seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (x < w) {
      const bw = 18 + rnd() * 40, bh = 60 + rnd() * 150;
      c.fillStyle = '#0a1030'; c.fillRect(x, h - bh, bw, bh);
      for (let yy = h - bh + 6; yy < h - 6; yy += 9) for (let xx = x + 3; xx < x + bw - 4; xx += 7) { if (rnd() < 0.55) { c.fillStyle = rnd() < 0.2 ? '#ffd27a' : '#9ad6ff'; c.fillRect(xx, yy, 4, 5); } }
      x += bw + 3 + rnd() * 6;
    }
  });
  if (style === 'night-sky') return texture('back:night', 256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#050818'); g.addColorStop(0.7, '#0f1a44'); g.addColorStop(1, '#1d2a5a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { c.fillStyle = '#ffffff'; c.globalAlpha = 0.25 + Math.random() * 0.75; const r = Math.random() < 0.1 ? 1.6 : 0.9; c.beginPath(); c.arc(Math.random() * w, Math.random() * h * 0.8, r, 0, 6.283); c.fill(); }
    c.globalAlpha = 1;
  });
  if (style === 'museum-next') return texture('back:museum', 256, 128, (c, w, h) => {
    c.fillStyle = '#e9e4da'; c.fillRect(0, 0, w, h);
    const cols = ['#e63946', '#2a9d8f', '#f1c40f', '#1d3557', '#e76f51'];
    for (let i = 0; i < 5; i++) { c.fillStyle = '#5a3a20'; c.fillRect(12 + i * 49, 34, 38, 50); c.fillStyle = cols[i]; c.fillRect(15 + i * 49, 37, 32, 44); }
  });
  if (style === 'sunset') return texture('back:sunset', 256, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b1a4a'); g.addColorStop(0.5, '#e0633a'); g.addColorStop(1, '#f7c56a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  return texture('back:' + style, 32, 32, (c, w, h) => { c.fillStyle = style || '#e8e8ee'; c.fillRect(0, 0, w, h); });
}

// ---------- メッシュの結合(addons なしで。頂点色) ----------
function mergeMeshes(meshes) {
  const pos = [], nor = [], col = [];
  const cc = new THREE.Color();
  for (const m of meshes) {
    m.updateWorldMatrix(true, false);
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone());
    g.applyMatrix4(m.matrixWorld);
    const p = g.attributes.position, n = g.attributes.normal;
    cc.copy(m.material.color);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(cc.r, cc.g, cc.b); }
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}
let MERGED_MAT = null;

// 1つの物の中で、同じ材質の 名札(tag)なしの部品を 1つのメッシュにまとめる(描く回数を減らして、そのぶん物を増やせるように)。
//   金属は「部品が外れる」(main._detach)ので まとめない。名札つき(ガラス・扉・文字・欠け)は そのまま。
function mergeGroup(group, mat) {
  if (mat === 'metal') return;
  const by = new Map();
  for (const m of group.children) {
    if (!m.isMesh || m.isInstancedMesh || m.userData.tag || !m.visible || m.children.length) continue;
    const k = m.material; if (Array.isArray(k)) continue;
    if (!by.has(k)) by.set(k, []); by.get(k).push(m);
  }
  for (const [mtl, list] of by) {
    if (list.length < 2) continue;
    const hasUv = list.every((m) => m.geometry.attributes.uv);
    const pos = [], nor = [], uv = [];
    for (const m of list) {
      m.updateMatrix();
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      g.applyMatrix4(m.matrix);
      const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); if (hasUv) uv.push(t.getX(i), t.getY(i)); }
      g.dispose(); group.remove(m);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    if (hasUv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mtl); mesh.renderOrder = list[0].renderOrder;
    group.add(mesh);
  }
}

export const World = {
  stage: null, objects: [], byId: new Map(), groups: new Map(),
  total: 0, alive: 0, destroyedCount: 0,
  bg: [], shadows: null, _shadowN: 0, _shadowMax: 0,
  scene: null, decor: [],
  linksFired: new Set(),

  init(scene) { this.scene = scene; },

  clear() {
    for (const o of this.objects) if (o.group) this.scene.remove(o.group);
    for (const b of this.bg) { this.scene.remove(b); b.geometry.dispose(); }
    if (this.shadows) { this.scene.remove(this.shadows); this.shadows.dispose(); this.shadows = null; }
    this.objects = []; this.byId = new Map(); this.groups = new Map(); this.bg = []; this.decor = [];
    this.total = 0; this.alive = 0; this.destroyedCount = 0; this.linksFired = new Set();
    this.rollOn = new Map(); this.spinners = []; this.backMesh = null;
    for (const r of this.roots || []) this.scene.remove(r);
    for (const m of this.extras || []) this.scene.remove(m);
    this.roots = []; this.cars = []; this.extras = [];
  },

  // ステージを読みこむ。20個ずつ数コマに分ける。onProgress(0〜1)
  async load(stage, onProgress) {
    this.clear();
    this.stage = stage;
    this._buildRoom(stage.room || {});
    const specs = stage.objects || [];
    const n = Math.max(0, specs.filter((s) => s.kind !== 'decor').length);
    this._shadowMax = Math.min(400, Math.max(1, specs.length * 2 + 40));
    this._makeShadows();
    let i = 0, idx = 0;
    while (i < specs.length) {
      const end = Math.min(specs.length, i + 20);
      for (; i < end; i++) { const n0 = this.objects.length; this._add(specs[i], idx++); for (let k = n0; k < this.objects.length; k++) this.objects[k].srcKind = specs[i].kind || 'box'; }
      if (onProgress) onProgress(i / Math.max(1, specs.length) * 0.9);
      await nextFrame();
    }
    // おかわり(stage.waves): 決まった時間に、床の空いている所へ 小さめの物が上から降ってくる。
    //   最初に作って隠しておく(数は最初から total に入る)。かたさではなく「物の数」で遊ぶ時間を延ばす(設計書 3-2)
    this.waves = []; this._waveAt = 0;
    let waves = stage.waves || [];
    if (!Array.isArray(waves)) { const W = waves, a = []; for (let t = W.from || 10; t <= (W.to || 40) + 1e-6; t += W.every || 3) a.push({ t, n: W.n || 3, kinds: W.kinds }); waves = a; }   // 書き方の短縮: { from, to, every, n }
    if (waves.length) {
      const cells = this._freeCells(), pool = this._wavePool(stage);
      let ci = 0, pi = 0;
      for (const [wi, w] of waves.entries()) {
        const gen = wi + 1, list = [];
        const kp = w.kinds ? pool.filter((o) => w.kinds.includes(o.kind)) : pool;
        // 小さな山: 同じ物を 2〜3段に積む(同じ stack 名。下を撃つと上が落ちて割れる = おかわりでも連鎖)
        let k = 0;
        while (k < (w.n || 6) && kp.length && cells.length) {
          const src = kp[pi++ % kp.length], cell = cells[ci++ % cells.length];
          // 細長い物(ピン・グラス・瓶・モニター・ギター・ロケット)と楽器は 積まずに 寄せて並べる(三角)。それ以外は 2〜3段に積む(高さ 1.1m まで: 手前で奥を隠さない)
          const [sw, sh0, sd] = src.size, h = Math.max(0.05, sh0), slim = h > 2 * Math.min(sw, sd) || !!src.sound;   // 楽器(音の出る物)も 並べる
          const tall = Math.min(slim && sw > 0.3 ? 2 : 3, (w.n || 6) - k, slim ? 3 : Math.max(1, Math.floor(1.1 / h))), stack = slim ? null : 'wv' + gen + '_' + k, ry = slim ? 0 : Math.random() * 6.28;
          const sp = Math.max(sw, sd) * 1.25 + 0.04, TRI = [[0, 0.08], [-0.5, -0.06], [0.5, -0.06]];
          for (let j = 0; j < tall; j++, k++) {
            const pos = slim ? [cell.x + TRI[j][0] * sp * 1.6, 0, cell.z + TRI[j][1] * sp * 2] : [cell.x, h * j, cell.z];
            const c = Object.assign({}, src.spec, { id: src.id + '~w' + gen + '_' + k, pos, rot: [0, ry + (slim ? 0 : j * 0.15), 0] });
            if (stack) c.stack = stack; else delete c.stack;
            delete c.on; delete c.group; delete c.needs; delete c.rollOn; delete c.lean;
            const n0 = this.objects.length; this._add(c, idx++);
            for (let q = n0; q < this.objects.length; q++) { const o = this.objects[q]; o.srcKind = c.kind || 'box'; o.alive = false; o.pending = gen; o.wave = gen; o.cell = cell; o.stackI = slim ? 0 : j; if (o.group) o.group.visible = false; this.hideShadow(o); list.push(o); }
          }
        }
        this.waves.push({ gen, t: w.t || 0, label: w.label || 'おかわり!', list, fired: false });
        await nextFrame();
      }
    }
    // 飾り(decor)を背景にまとめる
    if (this.decor.length) {
      const geo = mergeMeshes(this.decor);
      if (!MERGED_MAT) MERGED_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
      const m = new THREE.Mesh(geo, MERGED_MAT); m.matrixAutoUpdate = false;
      this.scene.add(m); this.bg.push(m);
      this.decor = [];
    }
    // 関係(on・stack・needs・rollOn)を結ぶ
    this.rollOn = new Map(); this.spinners = [];
    for (const o of this.objects) {
      if (o.on) { const s = this.byId.get(o.on); if (s) { (s.dependents || (s.dependents = [])).push(o); o.onObj = s; } }
      if (o.spec.needs) {   // 支えの全部が壊れたら落ちる(ピアノの胴と脚)
        o.needsList = o.spec.needs.map((id) => this.byId.get(id)).filter(Boolean);
        for (const s of o.needsList) (s.holders || (s.holders = [])).push(o);
      }
      if (o.spec.rollOn) { if (!this.rollOn.has(o.spec.rollOn)) this.rollOn.set(o.spec.rollOn, []); this.rollOn.get(o.spec.rollOn).push(o); }
      if (o.def && o.def.spin && o.group) this.spinners.push(o);
    }
    this.total = this.objects.reduce((a, o) => a + (o.countAs || 0), 0);
    this.alive = this.objects.reduce((a, o) => a + (o.alive ? o.countAs || 0 : 0), 0);
    void n;
    if (onProgress) onProgress(1);
  },

  // おかわりが降りる所: 床を 0.8m のます目に分け、物と重ならず・画面に映る ます(手前から)
  _freeCells() {
    const room = (this.stage && this.stage.room) || {}, [w, , d] = room.size || [12, 3.2, 16];
    const cam = Engine.camera.position, zBack = 1 - d, out = [], b = new THREE.Box3(), v = new THREE.Vector3();
    for (let z = Math.min(cam.z - 4.0, 0); z > zBack + 0.6; z -= 0.8) for (let x = -w / 2 + 0.6; x <= w / 2 - 0.6; x += 0.8) {
      b.min.set(x - 0.45, 0, z - 0.45); b.max.set(x + 0.45, 1.6, z + 0.45);
      if (this.objects.some((o) => o.box && o.box.max.y > 0.15 && o.box.intersectsBox(b))) continue;   // 床に近い 平たい物(レーンの板・じゅうたん)の上には 降りてよい
      v.set(x, 0.35, z).project(Engine.camera);
      if (v.z > 1 || v.x < -0.82 || v.x > 0.82 || v.y < -0.85 || v.y > 0.55) continue;
      out.push({ x, z });
    }
    out.sort((a, c) => Math.abs(a.x) - Math.abs(c.x) + (c.z - a.z) * 0.3);   // まん中・手前から
    return out;
  },
  // おかわりの元にする物: 床に置ける 小さめで、1〜3発で壊れる物(元の設定を写す)
  _wavePool(stage) {
    const ok = (o) => o.countAs && !o.virtual && !o.car && !o.wall && !o.spec.parent && !o.spec.on && o.srcKind === o.kind && o.maxDim >= 0.25 && o.maxDim <= 0.75 && o.maxHp <= 3 && o.mat !== 'lamp' && !o.drop && o.kind !== 'neon';
    let pool = this.objects.filter((o) => ok(o) && o.baseY < 0.3);
    if (pool.length < 2) pool = this.objects.filter(ok);
    // waveKinds: ステージで決めた種類(割れる・鳴る・1〜2発の物)。転がる物・部品ものの一部・かたい物は 除く
    if (stage.waveKinds) pool = this.objects.filter((o) => stage.waveKinds.includes(o.kind) && o.countAs && !o.spec.parent && o.srcKind === o.kind && !o.roll && o.maxHp <= 3);
    const fragile = (o) => ['glass', 'bottle', 'lamp', 'firework'].includes(o.mat) || o.maxHp <= 1 ? 0 : 1;
    pool.sort((a, b) => fragile(a) - fragile(b));   // 落ちると割れる物・1発の物を先に(山の連鎖が起きやすい)
    const seen = new Set(), uniq = [];   // 種類ごとに 1つ(いろいろ降ってくるように)
    for (const o of pool) if (!seen.has(o.kind)) { seen.add(o.kind); uniq.push(o); }
    return uniq;
  },
  // おかわりを出すか(main が 0.25秒ごとに呼ぶ)。決まった時間 t になったら。
  //   残りが 3個以下になったら 早めに出す(前の おかわりから 1.5秒たっていれば)= 空っぽの部屋をながめる時間を作らない
  nextWave(playT) {
    for (const w of this.waves || []) {
      if (w.fired) continue;
      const left = this.objects.reduce((a, o) => a + (o.alive && o.countAs && !o.wrecked ? 1 : 0), 0);
      if (playT >= w.t || (left <= 3 && playT - (this._waveAt || 0) >= 1.5)) { w.fired = true; this._waveAt = playT; return w; }
      return null;
    }
    return null;
  },

  _buildRoom(room) {
    const [w, h, d] = room.size || [12, 3.2, 16];
    const zFront = 1, zBack = zFront - d;
    const walls = [];
    const wallCol = room.wall || '#e8e8ee', ceilCol = room.ceiling || '#f4f4f8';
    const add = (col, sw, sh, sd, x, y, z) => { const m = new THREE.Mesh(Geo.box, material(col)); m.scale.set(sw, sh, sd); m.position.set(x, y, z); walls.push(m); };
    add(wallCol, 0.1, h, d, -w / 2, h / 2, zFront - d / 2);
    add(wallCol, 0.1, h, d, w / 2, h / 2, zFront - d / 2);
    if (!room.open) add(ceilCol, w, 0.1, d, 0, h + 0.05, zFront - d / 2);
    if (room.frame) {   // 奥の壁に 開口(ガラス壁など)をあけた枠
      const f = room.frame, [x0, x1, y0, y1] = f.open;
      add(wallCol, (x0 + w / 2), h, 0.12, (-w / 2 + x0) / 2, h / 2, f.z);
      add(wallCol, (w / 2 - x1), h, 0.12, (x1 + w / 2) / 2, h / 2, f.z);
      if (y1 < h) add(wallCol, x1 - x0, h - y1, 0.12, (x0 + x1) / 2, (y1 + h) / 2, f.z);
      if (y0 > 0) add(wallCol, x1 - x0, y0, 0.12, (x0 + x1) / 2, y0 / 2, f.z);
    }
    for (const b of room.blocks || []) add(b.color || wallCol, b.size[0], b.size[1], b.size[2], b.pos[0], b.pos[1] + b.size[1] / 2, b.pos[2]);
    if (!MERGED_MAT) MERGED_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
    const wm = new THREE.Mesh(mergeMeshes(walls), MERGED_MAT); wm.matrixAutoUpdate = false;
    this.scene.add(wm); this.bg.push(wm);
    // 床(模様)
    const floor = new THREE.Mesh(Geo.plane, new THREE.MeshLambertMaterial({ map: floorTexture(room.floor) }));
    floor.rotation.x = -Math.PI / 2; floor.scale.set(w, d, 1); floor.position.set(0, 0, zFront - d / 2); floor.updateMatrix(); floor.matrixAutoUpdate = false;
    this.scene.add(floor); this.bg.push(floor);
    // 奥(景色)
    const bt = backTexture(room.back || wallCol);
    const back = new THREE.Mesh(Geo.plane, room.back && room.back.indexOf('#') !== 0 ? new THREE.MeshBasicMaterial({ map: bt }) : new THREE.MeshLambertMaterial({ map: bt }));
    back.scale.set(w, h, 1); back.position.set(0, h / 2, zBack + 0.05); back.updateMatrix(); back.matrixAutoUpdate = false;
    this.scene.add(back); this.bg.push(back); this.backMesh = back;
  },
  // 奥の景色を差しかえる(シャッターが崩れて夕焼けが見える など)
  setBack(style) {
    const m = this.backMesh; if (!m) return;
    const bt = backTexture(style);
    m.material = style && style.indexOf('#') !== 0 ? new THREE.MeshBasicMaterial({ map: bt }) : new THREE.MeshLambertMaterial({ map: bt });
  },

  _makeShadows() {
    const mat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.35 });
    const im = new THREE.InstancedMesh(Geo.plane, mat, this._shadowMax);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < this._shadowMax; i++) { _m4.compose(ZERO, FLAT_Q, _sc.set(0, 0, 0)); im.setMatrixAt(i, _m4); }
    im.count = this._shadowMax; im.frustumCulled = false; im.renderOrder = 1;
    im.visible = Engine.prof.shadows !== false;
    this.scene.add(im); this.shadows = im; this._shadowN = 0;
  },
  setShadow(obj, x, y, z, k) {
    if (obj.shadowIdx == null || !this.shadows) return;
    const r = Math.max(obj.size[0], obj.size[2]) * 1.3 * (k || 1);
    _m4.compose(_pos.set(x, y, z), FLAT_Q, _sc.set(r, r, 1));
    this.shadows.setMatrixAt(obj.shadowIdx, _m4); this.shadows.instanceMatrix.needsUpdate = true;
  },
  hideShadow(obj) { if (obj.shadowIdx == null || !this.shadows) return; _m4.compose(ZERO, FLAT_Q, _sc.set(0, 0, 0)); this.shadows.setMatrixAt(obj.shadowIdx, _m4); this.shadows.instanceMatrix.needsUpdate = true; },

  _add(spec, idx) {
    const kind = spec.kind || 'box';
    if (kind === 'decor') {
      const { group } = Parts.make('decor', spec);
      group.position.fromArray(spec.pos || [0, 0, 0]); if (spec.rot) group.rotation.fromArray(spec.rot);
      this.scene.add(group); group.updateMatrixWorld(true);
      group.traverse((m) => { if (m.isMesh) this.decor.push(m); });
      this.scene.remove(group);
      return;
    }
    const def0 = PARTS[kind];
    if (def0 && def0.isWall) return this._addWall(spec, idx, def0);
    if (def0 && def0.isCar) return this._addCar(spec, idx, def0);
    if (def0 && def0.expand) {   // 部品もの(ドラムセット・ピアノ・自販機・陳列ケース)は複数の物に展開
      let last = null;
      for (const s of def0.expand(spec)) last = this._add(s, this.objects.length) || last;
      return last;
    }
    const def = def0 || PARTS.box;
    const { group, size } = Parts.make(kind, spec);
    mergeGroup(group, spec.mat || def.mat || 'wood');
    const pos = spec.pos || [0, 0, 0];
    group.position.fromArray(pos);
    if (spec.rot) group.rotation.fromArray(spec.rot);
    (spec.parent || this.scene).add(group); group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group);
    const mat = spec.mat || def.mat || 'wood';
    const M = MATS[mat] || MATS.wood;
    let hp = spec.hp != null ? spec.hp : def.hp != null ? def.hp : M.hp;
    if (spec.hp == null && hp > 1) hp = Math.min(hp, Math.max(size[0], size[1], size[2]) >= CONFIG.HP_BIG_DIM ? CONFIG.HP_CAP_BIG : CONFIG.HP_CAP);   // かたすぎない(設計書 3-2)
    else if (hp === 1 && spec.hp == null && CONFIG.BIG_ONE_MATS[mat] && Math.max(size[0], size[1], size[2]) >= CONFIG.BIG_ONE_DIM && !(def.drop || spec.drop)) hp = 2;   // 速く終わりすぎないように(設計書 9-2)
    const maxDim = Math.max(size[0], size[1], size[2]);
    const pts = Score.pointsFor(spec.pts != null ? spec.pts : def.pts, M.pts, maxDim);
    const obj = {
      idx, id: spec.id || (kind + '#' + idx), kind, spec, def, mat, M, hp, maxHp: hp, hits: 0, pts, group, box, size, maxDim,
      center: box.getCenter(new THREE.Vector3()), alive: true, falling: null,
      on: spec.on || null, stack: spec.stack || null, grp: spec.group || null,
      drop: spec.drop || (mat === 'lamp' ? (def.drop || M.drop) : (def.drop || null)),
      countAs: spec.countAs != null ? spec.countAs : 1, baseY: pos[1], shadowIdx: null, wall: null,
      radius: Math.max(size[0], size[2]) / 2,
      sound: spec.sound || def.sound || null, spark: spec.spark || def.spark || null,
    };
    if (spec.explode) obj.explode = spec.explode;
    if (spec.roll || def.roll) obj.roll = spec.roll || def.roll;
    if (kind === 'neon') obj.hp = obj.maxHp = spec.hp != null ? spec.hp : Math.max(1, (spec.text || 'GO!').length);
    if (kind === 'neon' && spec.pts == null) obj.pts = 10 * obj.maxHp;
    if (!spec.parent && maxDim >= 0.3 && this._shadowN < this._shadowMax) {
      obj.shadowIdx = this._shadowN++;
      this.setShadow(obj, pos[0], pos[1] + 0.006, pos[2], 1);
    }
    this.objects.push(obj);
    this.byId.set(obj.id, obj);
    if (obj.grp) { if (!this.groups.has(obj.grp)) this.groups.set(obj.grp, []); this.groups.get(obj.grp).push(obj); }
    return obj;
  },

  // 車 = 台(root)+ 傾き(tilt)の中に 21部品。車そのものは「1つ」と数える(部品は 0)。回転台(turntable)つきなら回る
  _addCar(spec, idx, def) {
    const pos = spec.pos || [0, 0, 0];
    const root = new THREE.Group(); root.position.set(pos[0], 0, pos[2]); if (spec.rot) root.rotation.fromArray(spec.rot);
    const tilt = new THREE.Group(); root.add(tilt);
    if (spec.turntable) tilt.position.y = 0.12;
    this.scene.add(root); root.updateMatrixWorld(true); this.roots.push(root);
    const car = { idx, id: spec.id || ('car#' + idx), kind: 'car', spec, def, mat: 'metal', M: MATS.metal, hp: 1, maxHp: 1, pts: 0, alive: true, virtual: true, countAs: 1,
      parts: [], root, tilt, body: null, size: [2.0, 1.4, 4.6], maxDim: 4.6, group: null, box: null, falling: null, grp: spec.group || null, shadowIdx: null,
      center: new THREE.Vector3(pos[0], 0.8, pos[2]), radius: 2.2, spin: 0, wrecked: false, jumpT: 0 };
    if (spec.turntable) {
      car.tt = this._add({ id: car.id + 'TT', kind: 'turntable', pos: [pos[0], 0, pos[2]], group: spec.group }, this.objects.length);
      car.spin = Math.PI * 2 / (spec.turntable.period || 20);
      car.tt.carRef = car;
    }
    for (const ps of def.carParts(spec)) {
      const o = this._add(Object.assign({}, ps, { parent: tilt, countAs: 0 }), this.objects.length);
      o.car = car; car.parts.push(o);
      if (ps.part === 'body') car.body = o;
    }
    if (this._shadowN < this._shadowMax) { car.shadowIdx = this._shadowN++; this.setShadow(car, pos[0], 0.006, pos[2], 0.5); }
    this.objects.push(car); this.byId.set(car.id, car); this.cars.push(car);
    if (car.grp) { if (!this.groups.has(car.grp)) this.groups.set(car.grp, []); this.groups.get(car.grp).push(car); }
    return car;
  },

  // 壁 = ブロックの格子。壁そのものは「1つ」と数える(ブロックは 0)
  _addWall(spec, idx, def) {
    def = def || PARTS.wall;
    const size = spec.size || def.size, grid = spec.grid || def.grid, pos = spec.pos || [0, 0, 0];
    const wall = { idx, id: spec.id || ('wall#' + idx), kind: 'wall', spec, def, mat: 'wall', M: MATS.wall, hp: 1, maxHp: 1, pts: spec.pts != null ? spec.pts : 0, alive: true, virtual: true,
      blocks: [], collapseAt: spec.collapseAt != null ? spec.collapseAt : def.collapseAt, countAs: 1, grp: spec.group || null, size, maxDim: Math.max(...size), group: null, falling: null, box: null,
      center: new THREE.Vector3(pos[0], pos[1] + size[1] / 2, pos[2]), shadowIdx: null };
    const [nx, ny, nz] = grid, bw = size[0] / nx, bh = size[1] / ny, bd = size[2] / nz;
    for (let iy = 0; iy < ny; iy++) for (let ix = 0; ix < nx; ix++) for (let iz = 0; iz < nz; iz++) {
      const bspec = { kind: def.block || 'wallBlock', pos: [pos[0] - size[0] / 2 + bw * (ix + 0.5), pos[1] + bh * iy, pos[2] - size[2] / 2 + bd * (iz + 0.5)], size: [bw, bh, bd], color: spec.color || def.color, mat: 'wall', countAs: 0, pts: 5 };
      const b = this._add(bspec, this.objects.length);
      b.wall = wall; wall.blocks.push(b);
    }
    this.objects.push(wall); this.byId.set(wall.id, wall);
    if (wall.grp) { if (!this.groups.has(wall.grp)) this.groups.set(wall.grp, []); this.groups.get(wall.grp).push(wall); }
    return wall;
  },

  // 画面の CSS px → 当たった物。返り値 { obj, point, normal, floor }
  raycast(cx, cy, out) {
    out = out || {};
    _ndc.set(cx / Engine.w * 2 - 1, -(cy / Engine.h) * 2 + 1);
    _ray.setFromCamera(_ndc, Engine.camera);
    const ray = _ray.ray;
    let best = null, bestD = Infinity, wreck = null, wreckD = Infinity;
    for (const o of this.objects) {
      if (!o.alive || o.falling || o.virtual || !o.box) continue;
      const p = ray.intersectBox(o.box, _pt);
      if (!p) continue;
      const d = p.distanceToSquared(ray.origin);
      if (o.wrecked) { if (d < wreckD) { wreckD = d; wreck = o; _wp.copy(p); } continue; }   // 大破した車の残骸は 後回し(箱が大きく、うしろの物を隠すため)
      if (d < bestD) { bestD = d; best = o; _best.copy(p); }
    }
    if (!best && wreck) { best = wreck; _best.copy(_wp); }
    if (!best) {   // 吸いつき(14px)
      const lim = CONFIG.SNAP_PX * Engine.s, lim2 = lim * lim;
      let sd = lim2;
      for (const o of this.objects) {
        if (!o.alive || o.falling || o.virtual || o.wrecked || !o.box) continue;
        Engine.project(o.center, _scr);
        if (_scr.z > 1) continue;
        const dx = _scr.x - cx, dy = _scr.y - cy, d2 = dx * dx + dy * dy;
        if (d2 < sd) { sd = d2; best = o; _best.copy(o.center); }
      }
    }
    if (best) {
      out.obj = best; out.point = _best; out.floor = false;
      out.normal = this.normalAt(best, _best, out.normal || new THREE.Vector3());
      return out;
    }
    out.obj = null; out.floor = true;
    const fp = ray.intersectPlane(_plane, _pt);
    if (fp && fp.distanceTo(ray.origin) < 40) out.point = fp;
    else { out.point = ray.at(14, _pt); }
    return out;
  },

  normalAt(obj, p, out) {
    const b = obj.box, c = obj.center;
    const hx = Math.max(1e-3, (b.max.x - b.min.x) / 2), hy = Math.max(1e-3, (b.max.y - b.min.y) / 2), hz = Math.max(1e-3, (b.max.z - b.min.z) / 2);
    const dx = (p.x - c.x) / hx, dy = (p.y - c.y) / hy, dz = (p.z - c.z) / hz;
    const ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz);
    if (ax >= ay && ax >= az) out.set(Math.sign(dx) || 1, 0, 0);
    else if (ay >= az) out.set(0, Math.sign(dy) || 1, 0);
    else out.set(0, 0, Math.sign(dz) || 1);
    return out;
  },

  // 箱を作り直す(欠けたとき・落ちているとき)
  refreshBox(obj) { if (!obj.group) return; obj.group.updateMatrixWorld(true); obj.box.setFromObject(obj.group); obj.box.getCenter(obj.center); },

  // 壊れた(見た目は消す。破片・音・点は main)
  destroy(obj) {
    if (!obj.alive) return false;
    obj.alive = false; obj.falling = null;
    if (obj.group) obj.group.visible = false;
    this.hideShadow(obj);
    if (obj.countAs) { this.alive -= obj.countAs; this.destroyedCount += obj.countAs; }
    return true;
  },

  // 壁のブロックが壊れた → 崩れる?(残りのブロックを返す。崩れないなら null)
  wallCheck(block) {
    const w = block.wall;
    if (!w || !w.alive) return null;
    const gone = w.blocks.filter((b) => !b.alive).length;
    if (gone / w.blocks.length >= w.collapseAt - 1e-6) { return w; }
    return null;
  },

  // 支え・積み荷: 壊れた物に乗っていた物(dependents)と、同じ stack で上にある物
  dependentsOf(obj) {
    const out = [];
    if (obj.dependents) for (const d of obj.dependents) if (d.alive && !d.falling) out.push(d);
    // 積み荷: 同じ stack で、この物の「真上に重なっている」物だけ(前は上の段 ぜんぶが落ちて、1発で山が消えた)
    if (obj.stack && obj.box) for (const o of this.objects) {
      if (o === obj || !o.alive || o.falling || o.stack !== obj.stack || o.baseY <= obj.baseY + 1e-3 || !o.box) continue;
      const ox = Math.min(o.box.max.x, obj.box.max.x) - Math.max(o.box.min.x, obj.box.min.x), oz = Math.min(o.box.max.z, obj.box.max.z) - Math.max(o.box.min.z, obj.box.min.z);
      if (ox > 0.02 && oz > 0.02) out.push(o);
    }
    return out;
  },

  // 落下物の球と、生きている物の箱の当たり
  hitTargets(center, radius, except, out) {
    out.length = 0;
    for (const o of this.objects) {
      if (!o.alive || o.falling || o.virtual || o.wrecked || o === except || !o.box) continue;
      if (o.box.distanceToPoint(center) <= radius) out.push(o);
    }
    return out;
  },
  // 半径の中の物(爆発)
  inRadius(center, radius, out) {
    out.length = 0;
    for (const o of this.objects) { if (!o.alive || o.virtual || o.wrecked || !o.center) continue; if (o.center.distanceTo(center) <= radius + o.radius) out.push(o); }
    return out;
  },

  // 生きている割合(group 名 か 素材名)
  aliveRatio(name) {
    let n = 0, a = 0;
    const list = this.groups.get(name);
    if (list) { for (const o of list) { n++; if (o.alive) a++; } }
    else for (const o of this.objects) if (o.mat === name && !o.virtual) { n++; if (o.alive) a++; }
    return n ? a / n : 1;
  },

  // ランダムに生きている物(自動プレイ用)
  randomAlive() {
    const list = this.objects.filter((o) => o.alive && !o.falling && !o.virtual && !o.wrecked);
    return list.length ? list[(Math.random() * list.length) | 0] : null;
  },

  // 関係(links)。壊れた直後に呼ぶ。返り値: 今回 発火した links
  checkLinks() {
    const fired = [];
    const links = (this.stage && this.stage.links) || [];
    links.forEach((l, i) => {
      if (this.linksFired.has(i) || l.when !== 'destroyed') return;
      const grp = this.groups.get(l.of), one = this.byId.get(l.of);
      let ok = false;
      if (grp) { const gone = grp.filter((o) => !o.alive).length; ok = l.count === 'all' ? gone === grp.length : gone >= (l.count || 1); }
      else if (one) ok = !one.alive;
      if (ok) { this.linksFired.add(i); fired.push(l); }
    });
    return fired;
  },
};

export function nextFrame() { return new Promise((r) => requestAnimationFrame(() => r())); }
