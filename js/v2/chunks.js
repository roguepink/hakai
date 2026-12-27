// 壊れる世界の芯(v2)。すべての物を「かたまり(箱)」で持ち、撃たれた所のまわりを削る。
//   ・見た目: 材質ごとに InstancedMesh 1つ(描く回数は 材質の数だけ)
//   ・撃つ: 光線と箱の当たり → 当たった所のまわり(半径)を削る。中心は粉々、外側は はじけ飛ぶ
//   ・支え: 同じ物どうしはつながり、ちがう物とは「上に乗る」でつながる。床に着く物が土台。
//           支えを失った塊は落ちる。重心が支えの外に出た塊は 傾いて落ちる(柱を壊すと上が落ちる)
//   ・落ちる・飛ぶ: 簡単な物理(重力・床や下の物に着地・はねる・止まると がれきになる)
//   ・破片: 小さな箱(上限あり・古いものから消える)
import * as THREE from '../../vendor/three/build/three.module.js';
import { triplanarMaterial, bevelBox } from './look.js';

// 材質: 見た目のグループ・音・ほこりの色・点
export const MAT = {
  plaster:  { g: 'plaster',  snd: 'plaster', dust: 0xd6d2c9, pts: 10, jit: 0.012, heavy: 1, st: 1, hard: 1.0, hp: 2 },
  concrete: { g: 'concrete', snd: 'concrete', dust: 0xb2ada3, pts: 12, jit: 0.02, heavy: 1.4, st: 1, hard: 1.7, hp: 2 },
  ceil:     { g: 'ceil',     snd: 'plaster', dust: 0xe2dfd8, pts: 8, jit: 0.01, heavy: 0.8, st: 1, hard: 0.9, hp: 2 },
  wood:     { g: 'wood',     snd: 'wood', dust: 0x7a5e44, pts: 15, jit: 0.07, heavy: 0.7, hp: 2 },
  metal:    { g: 'metal',    snd: 'metal', dust: 0x8a8a88, spark: 0xffb066, pts: 20, jit: 0.04, heavy: 1.2, hard: 1.2, hp: 2 },
  plastic:  { g: 'plastic',  snd: 'plastic', dust: 0x9a9a9a, pts: 15, jit: 0.04, heavy: 0.6, hp: 1 },
  fabric:   { g: 'plastic',  snd: 'soft', dust: 0x6a6f78, pts: 10, jit: 0.06, heavy: 0.5, hp: 1 },
  paper:    { g: 'plastic',  snd: 'paper', dust: 0xeeeeea, pts: 10, jit: 0.03, heavy: 0.4, hp: 1 },
  carpet:   { g: 'carpet',   snd: 'floor', dust: 0x6a6e74, pts: 4, jit: 0.03, heavy: 1, st: 1, hard: 1.3, hp: 2 },
  glass:    { g: 'glass',    snd: 'glass', dust: 0xdff4ff, pts: 30, heavy: 0.5, hp: 1 },
  lamp:     { g: 'glow',     snd: 'lamp', dust: 0xffffff, pts: 50, heavy: 0.5, hp: 1 },
  screen:   { g: 'glow',     snd: 'screen', dust: 0x777777, pts: 40, heavy: 0.5, hp: 2 },
  led:      { g: 'glow',     snd: 'zap', dust: 0x777777, pts: 10, heavy: 0.3, hp: 1 },
  // 2面目から使う材料
  marble:   { g: 'marble',   snd: 'concrete', dust: 0xeeeae2, pts: 14, jit: 0.03, heavy: 1.5, st: 1, hard: 1.5, hp: 3 },   // 大理石の柱・床・台
  stone:    { g: 'concrete', snd: 'concrete', dust: 0xc9c2b4, pts: 12, jit: 0.05, heavy: 1.5, st: 1, hard: 1.6, hp: 3 },   // 石・レンガ
  gold:     { g: 'chrome',   snd: 'metal', dust: 0xd9b860, spark: 0xffd070, pts: 40, jit: 0.03, heavy: 1.3, hard: 1.2, hp: 2 },
  chrome:   { g: 'chrome',   snd: 'metal', dust: 0xb8bcc2, spark: 0xffe0b0, pts: 25, jit: 0.02, heavy: 1.2, hard: 1.2, hp: 2 },
  paint:    { g: 'paint',    snd: 'car', dust: 0x9a9a9a, spark: 0xffb066, pts: 35, jit: 0.01, heavy: 1.3, hard: 1.3, hp: 3 },     // 車・機械の つやのある塗装
  rubber:   { g: 'plastic',  snd: 'soft', dust: 0x333333, pts: 8, jit: 0.04, heavy: 1, hp: 2 },
  ceramic:  { g: 'marble',   snd: 'glass_small', dust: 0xf2f0ea, pts: 30, jit: 0.02, heavy: 0.6, hp: 1 },                       // 陶器(つぼ・皿・便器でないもの)
  bottle:   { g: 'glass',    snd: 'glass_small', dust: 0xdff4ff, pts: 30, heavy: 0.4, hp: 1 },                                   // びん(色つきガラス)
  neon:     { g: 'glow',     snd: 'zap', dust: 0xffffff, pts: 40, heavy: 0.3, hp: 1 },
};
const GROUPS = ['plaster', 'concrete', 'ceil', 'wood', 'metal', 'plastic', 'carpet', 'marble', 'chrome', 'paint', 'glass', 'glow'];
const GSPEC = {
  plaster:  { kind: 'plaster', scale: 1.1, rough: 0.85, env: 0.35, grime: 0.38, bevel: false },
  concrete: { kind: 'concrete', scale: 0.8, rough: 0.92, env: 0.3, grime: 0.3, bevel: false },
  ceil:     { kind: 'plaster', scale: 1.6, rough: 0.9, env: 0.25, grime: 0, bevel: false },
  wood:     { kind: 'wood', scale: 0.9, rough: 0.5, env: 0.65, grime: 0.1, bevel: true },
  metal:    { kind: 'metal', scale: 1.2, rough: 0.36, metal: 0.7, env: 1.0, grime: 0.15, bevel: true },
  plastic:  { kind: 'plastic', scale: 3.0, rough: 0.5, env: 0.6, grime: 0.12, bevel: true },
  carpet:   { kind: 'carpet', scale: 1.7, rough: 1.0, env: 0.1, grime: 0, bevel: false },
  marble:   { kind: 'plaster', scale: 0.55, rough: 0.14, env: 1.3, grime: 0.05, bevel: true },
  chrome:   { kind: 'metal', scale: 1.6, rough: 0.22, metal: 0.6, env: 1.8, grime: 0, bevel: true },   // 映りこみが暗い部屋でも黒くならないように 少しおさえる
  paint:    { kind: 'plastic', scale: 3.0, rough: 0.12, metal: 0.35, env: 1.6, grime: 0, bevel: true },
};
// 状態
const ST_STATIC = 0, ST_DYN = 1, ST_RUBBLE = 2, ST_GONE = 3;
const FLASH_T = 0.09;   // 当たった物が 白く光る 秒
const NEAR_FADE = 1.2, NEAR_BIG = 2.4;   // カメラから これより近い 飛ぶ物・がれき・破片は 消す(m)
const SHELL = /^(wall[LRBF](-sill|-base)?|pane|slab|joist|beam|pillar|lamp)$/;   // 部屋の から(エリアを クリアしても くずさない)
const PRUNE = /^(wall[LRBF]|slab|partition)$/;   // ぶら下がりを 落とす 板(かべ・天井・間の壁)
const GX0 = -26, GZ0 = -46, GC = 0.5, GW = 104, GD = 112;   // x -26〜26・z -46〜10   // 床の升目(落ちる物の着地を速く探す)

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _ax = new THREE.Vector3(), _dq = new THREE.Quaternion(), _de = new THREE.Euler();

export const World = {
  scene: null, root: null, prof: null,
  N: 0, bodies: [], groupMesh: {}, grpOf: null,
  // 箱ごとの数字
  cx: null, cy: null, cz: null, hx: null, hy: null, hz: null,   // 今の当たり判定の箱(中心・半分の大きさ)
  ox: null, oy: null, oz: null, ux: null, uy: null, uz: null,   // 元の中心・元の半分の大きさ(回る前)
  state: null, body: null, mat: null, slot: null, anchor: null, cnt: null, col: null,
  intra: null, sup: null, touch: null,
  grid: null,
  dyn: [], dynMax: 500,
  total: 0, destroyed: 0, dirty: false, lampsTotal: 0, lampsAlive: 0,
  frags: null, shards: null,
  events: null,   // { onLand(p, speed, mat, size), onRelease(n, center) } を main がつなぐ
  matList: null,

  init(scene, prof) {
    this.scene = scene; this.prof = prof;
    this.root = new THREE.Group(); scene.add(this.root);
    this.mats = {};
    for (const g of GROUPS) {
      if (g === 'glass') this.mats[g] = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22, envMapIntensity: 2.4, depthWrite: false });
      else if (g === 'glow') this.mats[g] = new THREE.MeshBasicMaterial({ color: 0xffffff });
      else this.mats[g] = triplanarMaterial(GSPEC[g]);
    }
    this.geoBevel = bevelBox(0.08); this.geoBox = new THREE.BoxGeometry(1, 1, 1);
    // 破片(ふつう)とガラスの破片
    this.fragMat = triplanarMaterial({ kind: 'concrete', scale: 3, rough: 0.8, env: 0.4, grime: 0 });
    this.shardMat = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.02, metalness: 0.3, transparent: true, opacity: 0.9, envMapIntensity: 3.2, emissive: 0xa8d0e8, emissiveIntensity: 0.55, side: THREE.DoubleSide });   // 暗い部屋でも きらっと 光る
    this.setQuality(prof);
  },

  setQuality(prof) {
    this.prof = prof;
    const mk = (name, mat, n) => {
      if (this[name]) { this.root.remove(this[name].mesh); this[name].mesh.dispose(); }
      const mesh = new THREE.InstancedMesh(this.geoBox, mat, n);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
      mesh.setColorAt(0, _c.set(0xffffff));
      _m.makeScale(0, 0, 0); for (let i = 0; i < n; i++) mesh.setMatrixAt(i, _m);
      mesh.count = n; this.root.add(mesh);
      const o = { mesh, n, next: 0, rest: new Uint8Array(n), life: new Float32Array(n), p: new Float32Array(n * 3), v: new Float32Array(n * 3), q: [], w: new Float32Array(n * 3), s: new Float32Array(n * 3), any: false };
      for (let i = 0; i < n; i++) o.q.push(new THREE.Quaternion());
      this[name] = o;
    };
    mk('frags', this.fragMat, prof.frags || 500);
    mk('shards', this.shardMat, prof.shards || 240);
    this.dynMax = prof.dyn || 500;
    if (this.N) this._rebuildMeshes();
  },

  // ---------- 読みこみ ----------
  load(K) {
    this.clear();
    const C = K.chunks, N = C.length;
    this.N = N; this.bodies = K.bodies;
    const F = (n) => new Float32Array(n);
    this.cx = F(N); this.cy = F(N); this.cz = F(N); this.hx = F(N); this.hy = F(N); this.hz = F(N);
    this.ox = F(N); this.oy = F(N); this.oz = F(N); this.ux = F(N); this.uy = F(N); this.uz = F(N);
    this.state = new Uint8Array(N); this.body = new Int32Array(N); this.mat = new Array(N); this.slot = new Int32Array(N);
    this.anchor = new Uint8Array(N); this.cnt = new Uint8Array(N); this.hp = new Uint8Array(N); this.slack = new Float32Array(N); this.col = new Float32Array(N * 3); this.grpOf = new Array(N);
    this.total = 0; this.destroyed = 0; this.lampsTotal = 0; this._rq = []; this._rub = []; this._rubK = 0;
    this._dqs = []; this._dk = null;   // へこみ(車の板など dent の物): 見た目だけ 少し 押しこんで かたむける
    this.areaOf = new Uint8Array(N); this.counted = new Uint8Array(N); this.atot = new Int32Array(16); this.adest = new Int32Array(16);   // エリアごとの数
    for (const b of this.bodies) { b.tot = 0; b.gone = 0; }
    this.tgTot = {}; this.tgGone = {}; this.tgArea = {}; this.tgPct = {}; this.tgMark = {}; this.tgSkip = {}; this.tgBox = {}; this.tgHard = {};
    let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) {
      const c = C[i];
      this.cx[i] = this.ox[i] = (c.x0 + c.x1) / 2; this.cy[i] = this.oy[i] = (c.y0 + c.y1) / 2; this.cz[i] = this.oz[i] = (c.z0 + c.z1) / 2;
      this.hx[i] = this.ux[i] = (c.x1 - c.x0) / 2; this.hy[i] = this.uy[i] = (c.y1 - c.y0) / 2; this.hz[i] = this.uz[i] = (c.z1 - c.z0) / 2;
      this.body[i] = c.body; this.mat[i] = c.mat; this.grpOf[i] = (MAT[c.mat] || MAT.plaster).g;
      { const hm = parseFloat((location.hash.match(/hp=([0-9.]+)/) || [])[1]) || this.hpMul || 1, hv = ((MAT[c.mat] || MAT.plaster).hp || 1) * (c.mat === 'glass' || c.mat === 'bottle' || c.mat === 'lamp' ? 1 : hm * (this.bodies[c.body].hpk || 1));   // hpk = 物ごとの かたさ(車など)
        const tb = this.bodies[c.body], hcap = tb.tg && tb.cnt && !tb.hpk ? (tb.tgMark ? 2.6 : 2.8) * hm : 255;   // 数える物(のこり○個・▼)は かたすぎないように(最後の1個で 時間切れに しない)。hpk で かたさを決めた物(車など)は そのまま
        this.hp[i] = Math.max(1, Math.min(255, Math.floor(Math.min(hv, hcap) + rnd()))); }   // 何発で こわれるか(面ごとの倍率 hpMul・#hp=1.5 で試せる)
      const b = this.bodies[c.body];
      this.anchor[i] = (c.y0 <= 0.001 || b.fixed) ? 1 : 0;   // fixed = 天井を支える はり(エリアの間の壁の上)
      this.cnt[i] = b.cnt ? 1 : 0; if (b.cnt) { this.total++; this.atot[c.area || 0]++; b.tot++; if (b.tg) { this.tgTot[b.tg] = (this.tgTot[b.tg] || 0) + 1; this.tgGone[b.tg] = 0; this.tgArea[b.tg] = c.area || 0; this.tgPct[b.tg] = b.tgPct; this.tgMark[b.tg] = b.tgMark; if (b.hpk) this.tgHard[b.tg] = 1; const B = this.tgBox[b.tg] || (this.tgBox[b.tg] = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]); B[0] = Math.min(B[0], c.x0); B[1] = Math.max(B[1], c.x1); B[2] = Math.min(B[2], c.y0); B[3] = Math.max(B[3], c.y1); B[4] = Math.min(B[4], c.z0); B[5] = Math.max(B[5], c.z1); } }
      this.areaOf[i] = c.area || 0;
      if (c.mat === 'lamp') this.lampsTotal++;
      const jit = (MAT[c.mat] || {}).jit || 0, k = 1 + (rnd() - 0.5) * 2 * jit;
      _c.set(c.color); this.col[i * 3] = _c.r * k; this.col[i * 3 + 1] = _c.g * k; this.col[i * 3 + 2] = _c.b * k;
    }
    this.lampsAlive = this.lampsTotal;
    this._rebuildMeshes();
    this._buildGrid();
    this._buildContacts();
    this.dirty = true; this.solve(true);   // 作った時点の形は 崩れない(遠い天井の許し幅を覚える)
    this.dirty = false;
  },

  _rebuildMeshes() {
    for (const g in this.groupMesh) { this.root.remove(this.groupMesh[g]); this.groupMesh[g].dispose(); }
    this.groupMesh = {};
    const counts = {}; for (const g of GROUPS) counts[g] = 0;
    for (let i = 0; i < this.N; i++) this.slot[i] = counts[this.grpOf[i]]++;
    for (const g of GROUPS) {
      if (!counts[g]) continue;
      const plain = !/bevel1/.test(location.hash) || !(GSPEC[g] && GSPEC[g].bevel) || !this.prof.bevel;   // 2026-12-20: 角を削らない(継ぎ目の線が出て レゴに見えるため)。#bevel1 で前の見た目
      const mesh = new THREE.InstancedMesh(plain ? this.geoBox : this.geoBevel, this.mats[g], counts[g]);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
      mesh.castShadow = !!this.prof.shadows && (g === 'wood' || g === 'metal' || g === 'plastic' || g === 'concrete' || g === 'marble' || g === 'chrome' || g === 'paint');
      mesh.receiveShadow = !!this.prof.shadows && g !== 'glow';
      if (g === 'glass') mesh.renderOrder = 1;
      this.groupMesh[g] = mesh; this.root.add(mesh);
    }
    for (let i = 0; i < this.N; i++) { this._writeStatic(i); const m = this.groupMesh[this.grpOf[i]]; _c.setRGB(this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]); m.setColorAt(this.slot[i], _c); }
    for (const g in this.groupMesh) { const m = this.groupMesh[g]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  },
  _writeStatic(i) {
    const m = this.groupMesh[this.grpOf[i]];
    if (this.state[i] === ST_GONE) _m.makeScale(0, 0, 0);
    else if (this.state[i] === ST_RUBBLE && this._rq && this._rq[i]) _m.compose(_p.set(this.cx[i], this.cy[i], this.cz[i]), this._rq[i], _s.set(this.ux[i] * 2, this.uy[i] * 2, this.uz[i] * 2));
    else _m.compose(_p.set(this.ox[i], this.oy[i], this.oz[i]), (this._dqs && this._dqs[i]) || _q.identity(), _s.set(this.ux[i] * 2, this.uy[i] * 2, this.uz[i] * 2));   // _dqs = へこみの かたむき
    m.setMatrixAt(this.slot[i], _m); m.instanceMatrix.needsUpdate = true;
  },
  _hide(i) { const m = this.groupMesh[this.grpOf[i]]; _m.makeScale(0, 0, 0); m.setMatrixAt(this.slot[i], _m); m.instanceMatrix.needsUpdate = true; },

  clear() {
    this._sink = null; this._cq = null; this._fd = []; this._fl = []; this._flOn = null; this.endFinale && this.endFinale();
    for (const d of this.dyn) d.dead = true;
    this.dyn.length = 0;
    for (const name of ['frags', 'shards']) { const o = this[name]; if (!o) continue; o.life.fill(0); _m.makeScale(0, 0, 0); for (let i = 0; i < o.n; i++) o.mesh.setMatrixAt(i, _m); o.mesh.instanceMatrix.needsUpdate = true; }
  },

  // ---------- 升目 ----------
  _cellRange(x0, z0, x1, z1) {
    const a = Math.max(0, Math.floor((x0 - GX0) / GC)), b = Math.min(GW - 1, Math.floor((x1 - GX0) / GC));
    const c = Math.max(0, Math.floor((z0 - GZ0) / GC)), d = Math.min(GD - 1, Math.floor((z1 - GZ0) / GC));
    return [a, b, c, d];
  },
  _gridAdd(i) {
    const [a, b, c, d] = this._cellRange(this.cx[i] - this.hx[i], this.cz[i] - this.hz[i], this.cx[i] + this.hx[i], this.cz[i] + this.hz[i]);
    for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) this.grid[x * GD + z].push(i);
  },
  _buildGrid() { this.grid = []; for (let k = 0; k < GW * GD; k++) this.grid.push([]); for (let i = 0; i < this.N; i++) this._gridAdd(i); },

  // ---------- つながり ----------
  _buildContacts() {
    const N = this.N, e = 0.012;
    this.intra = []; this.sup = []; this.touch = [];
    for (let i = 0; i < N; i++) { this.intra.push([]); this.sup.push([]); this.touch.push([]); }
    const stamp = new Int32Array(N).fill(-1);
    const ov = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0);
    for (let i = 0; i < N; i++) {
      const ax0 = this.cx[i] - this.hx[i], ax1 = this.cx[i] + this.hx[i], ay0 = this.cy[i] - this.hy[i], ay1 = this.cy[i] + this.hy[i], az0 = this.cz[i] - this.hz[i], az1 = this.cz[i] + this.hz[i];
      const [a, b, c, d] = this._cellRange(ax0 - e, az0 - e, ax1 + e, az1 + e);
      for (let gx = a; gx <= b; gx++) for (let gz = c; gz <= d; gz++) for (const j of this.grid[gx * GD + gz]) {
        if (j <= i || stamp[j] === i) continue; stamp[j] = i;
        const bx0 = this.cx[j] - this.hx[j], bx1 = this.cx[j] + this.hx[j], by0 = this.cy[j] - this.hy[j], by1 = this.cy[j] + this.hy[j], bz0 = this.cz[j] - this.hz[j], bz1 = this.cz[j] + this.hz[j];
        const ox = ov(ax0, ax1, bx0, bx1), oy = ov(ay0, ay1, by0, by1), oz = ov(az0, az1, bz0, bz1);
        if (ox < -e || oy < -e || oz < -e) continue;
        const pos = (ox > e ? 1 : 0) + (oy > e ? 1 : 0) + (oz > e ? 1 : 0);
        if (pos < 2) continue;   // 角や辺が触れているだけ
        const same = this.body[i] === this.body[j];
        if (same) { this.intra[i].push(j); this.intra[j].push(i); continue; }
        this.touch[i].push(j); this.touch[j].push(i);
        if (ox > e && oz > e) {   // 上下に重なる面
          if (Math.abs(ay0 - by1) < e * 2) this.sup[i].push(j);          // i が j の上に乗る
          else if (Math.abs(by0 - ay1) < e * 2) this.sup[j].push(i);
        }
      }
    }
  },

  // ---------- 支えの計算(何かが消えたコマに1回) ----------
  solve(dry) {
    if (!this.dirty) return 0;
    this.dirty = false;
    const N = this.N, comp = new Int32Array(N).fill(-1), comps = [];
    const stack = [];
    for (let i = 0; i < N; i++) {
      if (this.state[i] !== ST_STATIC || comp[i] >= 0) continue;
      const id = comps.length, list = [];
      comp[i] = id; stack.push(i);
      while (stack.length) { const k = stack.pop(); list.push(k); for (const j of this.intra[k]) if (this.state[j] === ST_STATIC && comp[j] < 0) { comp[j] = id; stack.push(j); } }
      comps.push(list);
    }
    const nc = comps.length, stable = new Uint8Array(nc), stick = new Uint8Array(nc), comX = new Float32Array(nc), comZ = new Float32Array(nc);
    for (let c = 0; c < nc; c++) {
      const L = comps[c]; let sx = 0, sz = 0, sw = 0, anc = false;
      for (const i of L) { const w = this.ux[i] * this.uy[i] * this.uz[i] + 1e-6; sx += this.cx[i] * w; sz += this.cz[i] * w; sw += w; if (this.anchor[i]) anc = true; }
      comX[c] = sx / sw; comZ[c] = sz / sw;
      if (anc) stable[c] = 1;
      if (this.bodies[this.body[L[0]]].stick) stick[c] = 1;
    }
    let changed = true, pass = 0;
    while (changed && pass < 16) {
      changed = false; pass++;
      for (let c = 0; c < nc; c++) {
        if (stable[c]) continue;
        const L = comps[c];
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, ok = false;
        for (const i of L) {
          let sup = false;
          for (const j of this.sup[i]) if (this.state[j] === ST_STATIC && stable[comp[j]]) { sup = true; break; }
          if (!sup && stick[c]) for (const j of this.touch[i]) if (this.state[j] === ST_STATIC && stable[comp[j]]) { sup = true; break; }
          if (sup) { ok = true; x0 = Math.min(x0, this.cx[i] - this.hx[i]); x1 = Math.max(x1, this.cx[i] + this.hx[i]); z0 = Math.min(z0, this.cz[i] - this.hz[i]); z1 = Math.max(z1, this.cz[i] + this.hz[i]); }
        }
        if (!ok) continue;
        const m = 0.28;
        if (stick[c] || this.bodies[this.body[L[0]]].span || (comX[c] >= x0 - m && comX[c] <= x1 + m && comZ[c] >= z0 - m && comZ[c] <= z1 + m)) { stable[c] = 1; changed = true; L.supOk = true; }
        else comps[c].tip = [Math.max(x0, Math.min(x1, comX[c])), Math.max(z0, Math.min(z1, comZ[c]))];   // 傾く支点
      }
    }
    // 支えのない塊を落とす
    let released = 0, rx = 0, ry = 0, rz = 0;
    // 梁・天井: 支えから span(m)より遠い所は 自分の重さで折れて落ちる(柱を壊すと 上が落ちる)
    for (let c = 0; c < nc; c++) {
      const L = comps[c]; if (!stable[c] || !L.supOk) continue;
      const span = this.bodies[this.body[L[0]]].span; if (!span) continue;
      const S = [];
      for (const i of L) { for (const j of this.sup[i]) if (this.state[j] === ST_STATIC && stable[comp[j]]) { S.push(i); break; } }
      if (!S.length) continue;
      for (const i of L) {
        let dm = 1e9; for (const j of S) { const dx = this.cx[i] - this.cx[j], dz = this.cz[i] - this.cz[j]; const dd = dx * dx + dz * dz; if (dd < dm) dm = dd; }
        if (dry) { if (dm > span * span) this.slack[i] = dm * 1.05 + 0.02; continue; }
        if (dm > Math.max(span * span, this.slack[i])) { this._toDyn(i, (Math.random() - 0.5) * 0.3, -0.3, (Math.random() - 0.5) * 0.3, 1.2); released++; rx += this.cx[i]; ry += this.cy[i]; rz += this.cz[i]; }
      }
    }
    if (dry) { let u = 0; const nm = {}; for (let c = 0; c < nc; c++) if (!stable[c]) { u += comps[c].length; const b = this.bodies[this.body[comps[c][0]]]; const k = (b.name || "?") + "/" + this.mat[comps[c][0]] + "@" + this.cy[comps[c][0]].toFixed(2); nm[k] = (nm[k] || 0) + comps[c].length; } this.initLoose = u; this.initLooseNames = nm; this.initPrune = this._prune(true).n; return 0; }
    for (let c = 0; c < nc; c++) {
      if (stable[c]) continue;
      const L = comps[c], tip = L.tip;
      for (const i of L) {
        let vx = (Math.random() - 0.5) * 0.3, vz = (Math.random() - 0.5) * 0.3;
        if (tip) { const dx = comX[c] - tip[0], dz = comZ[c] - tip[1], d = Math.hypot(dx, dz) || 1; vx += dx / d * 1.2; vz += dz / d * 1.2; }   // 支えの外へ倒れる
        this._toDyn(i, vx, -0.2, vz, 1.5);
        released++; rx += this.cx[i]; ry += this.cy[i]; rz += this.cz[i];
      }
    }
    { const pr = this._prune(); if (pr.n) { released += pr.n; rx += pr.x; ry += pr.y; rz += pr.z; } }
    if (released && this.events && this.events.onRelease) this.events.onRelease(released, _v.set(rx / released, ry / released, rz / released));
    return released;
  },
  // かべ・天井の板で、まわりから 切れて ぶら下がっている所(下に何もなく、となりが 1〜2個だけ)を 落とす(宙に 浮いて 見えない)
  _prune(dry) {
    const res = { n: 0, x: 0, y: 0, z: 0 }, Q = [], inQ = this._pq || (this._pq = new Uint8Array(this.N));
    if (inQ.length !== this.N) this._pq = new Uint8Array(this.N);
    for (let i = 0; i < this.N; i++) if (this.state[i] === ST_STATIC && !this.anchor[i] && PRUNE.test(this.bodies[this.body[i]].name)) { Q.push(i); this._pq[i] = 1; }
    let guard = 0;
    while (Q.length && guard++ < 200000) {
      const i = Q.pop(); this._pq[i] = 0;
      if (this.state[i] !== ST_STATIC) continue;
      let up = 0, side = 0, down = 0;
      for (const j of this.intra[i]) { if (this.state[j] !== ST_STATIC) continue; const dy = this.cy[j] - this.cy[i]; if (dy < -this.hy[i] * 0.5) down++; else if (dy > this.hy[i] * 0.5) up++; else side++; }
      for (const j of this.sup[i]) if (this.state[j] === ST_STATIC) { down++; break; }
      if (down) continue;
      if (up + side <= 1 || (up === 0 && side <= 2)) {
        if (dry) { res.n++; continue; }
        this._toDyn(i, (Math.random() - 0.5) * 0.4, -0.4, (Math.random() - 0.5) * 0.4, 1.5);
        res.n++; res.x += this.cx[i]; res.y += this.cy[i]; res.z += this.cz[i];
        for (const j of this.intra[i]) if (this.state[j] === ST_STATIC && !this._pq[j] && !this.anchor[j]) { this._pq[j] = 1; Q.push(j); }
      }
    }
    return res;
  },
  // 確かめ用: 何にも ふれずに 宙に うかんでいる かたまり(動いていない物)の数
  floatCount(info) {
    if (this.dirty) this.solve();   // 撃った直後(次のコマで 落ちる前)は 数えない
    let n = 0; const nm = {}, prev = this._flPrev || new Set(), now = new Set(); this._flPrev = now;   // 2回 つづけて 浮いている物だけ 数える
    const add = (i, k) => { now.add(i); if (!prev.has(i)) return; n++; if (info) { const key = k + ':' + this.bodies[this.body[i]].name + '/' + this.mat[i] + '@' + this.cy[i].toFixed(1); nm[key] = (nm[key] || 0) + 1; } };
    for (let i = 0; i < this.N; i++) {
      if (this.state[i] !== ST_STATIC || this.anchor[i]) continue;
      let ok = false;
      for (const j of this.intra[i]) if (this.state[j] === ST_STATIC) { ok = true; break; }
      if (!ok) for (const j of this.touch[i]) if (this.state[j] === ST_STATIC) { ok = true; break; }
      if (!ok) add(i, 'S');
    }
    for (let i = 0; i < this.N; i++) {   // がれき: 下に 何もない
      if (this.state[i] !== ST_RUBBLE) continue;
      const bottom = this.cy[i] - this.hy[i]; if (bottom < 0.1) continue;
      const g = this._groundAt(this.cx[i] - this.hx[i] * 0.6, this.cz[i] - this.hz[i] * 0.6, this.cx[i] + this.hx[i] * 0.6, this.cz[i] + this.hz[i] * 0.6, bottom + 0.02, i);
      if (g < bottom - 0.3) add(i, 'R' + (bottom - g).toFixed(1));
    }
    return info ? nm : n;
  },

  // ---------- 撃つ ----------
  // 光線 → いちばん手前の箱。返り値 { i, t, point, normal } か null
  raycast(ro, rd, out) {
    let best = 1e9, bi = -1, bax = 0, bsg = 0;
    const ix = 1 / (rd.x || 1e-9), iy = 1 / (rd.y || 1e-9), iz = 1 / (rd.z || 1e-9);
    for (let i = 0; i < this.N; i++) {
      const s = this.state[i]; if (s !== ST_STATIC && s !== ST_RUBBLE) continue;
      let t1 = (this.cx[i] - this.hx[i] - ro.x) * ix, t2 = (this.cx[i] + this.hx[i] - ro.x) * ix;
      let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2), ax = 0, sg = t1 < t2 ? -1 : 1;
      t1 = (this.cy[i] - this.hy[i] - ro.y) * iy; t2 = (this.cy[i] + this.hy[i] - ro.y) * iy;
      let a = Math.min(t1, t2); if (a > tmin) { tmin = a; ax = 1; sg = t1 < t2 ? -1 : 1; } tmax = Math.min(tmax, Math.max(t1, t2));
      t1 = (this.cz[i] - this.hz[i] - ro.z) * iz; t2 = (this.cz[i] + this.hz[i] - ro.z) * iz;
      a = Math.min(t1, t2); if (a > tmin) { tmin = a; ax = 2; sg = t1 < t2 ? -1 : 1; } tmax = Math.min(tmax, Math.max(t1, t2));
      if (tmax >= Math.max(tmin, 0) && tmin < best && tmin > 0) { best = tmin; bi = i; bax = ax; bsg = sg; }
    }
    if (bi < 0) return null;
    out.i = bi; out.t = best; out.point.copy(ro).addScaledVector(rd, best);
    out.normal.set(bax === 0 ? bsg : 0, bax === 1 ? bsg : 0, bax === 2 ? bsg : 0);
    return out;
  },
  // 光線のそばで いちばん近い箱(空振りをなくす)。maxD = 光線からの距離の上限
  nearest(ro, rd, maxD, out) {
    let best = 1e9, bi = -1;
    for (let i = 0; i < this.N; i++) {
      const s = this.state[i]; if (s !== ST_STATIC && s !== ST_RUBBLE) continue;
      _v.set(this.cx[i] - ro.x, this.cy[i] - ro.y, this.cz[i] - ro.z);
      const t = _v.dot(rd); if (t < 0.5) continue;
      const d2 = _v.lengthSq() - t * t, r = Math.max(this.hx[i], this.hy[i], this.hz[i]);
      const d = Math.max(0, Math.sqrt(Math.max(0, d2)) - r) / (1 + t * 0.06);
      if (d < best) { best = d; bi = i; }
    }
    if (bi < 0 || best > maxD) return null;
    out.i = bi; out.point.set(this.cx[bi], this.cy[bi], this.cz[bi]);
    out.normal.copy(rd).multiplyScalar(-1); out.t = out.point.distanceTo(ro);
    return out;
  },

  // 当たった所のまわりを削る。p = 中心、n = 面の向き、r = 半径。返り値 { n(消えた数), pts, cnt(割合に数える数), byMat{}, big }
  blast(p, n, r, opt) {
    opt = opt || {};
    const res = { n: 0, chip: 0, pts: 0, cnt: 0, byMat: {}, glass: 0, lamp: 0, maxHeavy: 0 };
    this._shotId = (this._shotId || 0) + 1;
    const cand = [], fl = [], hb = opt.hit != null && opt.hit >= 0 ? this.body[opt.hit] : -1;
    const R = r + 0.6;
    for (let i = 0; i < this.N; i++) {
      const s = this.state[i]; if (s !== ST_STATIC && s !== ST_RUBBLE) continue;
      const dxc = this.cx[i] - p.x, dyc = this.cy[i] - p.y, dzc = this.cz[i] - p.z;
      if (Math.abs(dxc) > R + this.hx[i] || Math.abs(dyc) > R + this.hy[i] || Math.abs(dzc) > R + this.hz[i]) continue;
      // 箱の中で いちばん近い点までの距離(面の向きには浅く: 穴は広く浅く)
      const qx = Math.max(this.cx[i] - this.hx[i], Math.min(p.x, this.cx[i] + this.hx[i])) - p.x;
      const qy = Math.max(this.cy[i] - this.hy[i], Math.min(p.y, this.cy[i] + this.hy[i])) - p.y;
      const qz = Math.max(this.cz[i] - this.hz[i], Math.min(p.z, this.cz[i] + this.hz[i])) - p.z;
      const dn = qx * n.x + qy * n.y + qz * n.z;
      const hd = (MAT[this.mat[i]] || MAT.plaster).hard || 1;
      const d2 = (qx * qx + qy * qy + qz * qz - dn * dn + dn * dn * 2.2) * hd;   // かたい物は 削れる範囲が小さい
      if (d2 <= r * r || i === opt.hit) cand.push([d2, i]);
      else if (opt.hit != null && opt.hit >= 0 && s === ST_STATIC && fl.length < 40 && this.body[i] === hb && dxc * dxc + dyc * dyc + dzc * dzc < 0.8) fl.push(i);   // 当たった物の まわりも 光らせる
    }
    cand.sort((a, b) => a[0] - b[0]);
    const lim = opt.max || 60;
    for (let k = 0; k < cand.length && res.n + res.chip < lim; k++) {
      const i = cand[k][1]; if (this.state[i] === ST_GONE || this.state[i] === ST_DYN) continue;
      const d = Math.sqrt(cand[k][0]), mat = this.mat[i], b = this.bodies[this.body[i]];
      if (b.shatter) { this._shatterBody(this.body[i], p, n, res); continue; }
      // 体力が残っていれば ひびが入って 欠けるだけ(すぐには こわれない)
      if (this.state[i] === ST_STATIC) {   // 真ん中は 2、まわりは 1 だけ体力を減らす
        const dmg = (i === opt.hit || d < r * 0.35) ? 2 : 1;
        if (this.hp[i] > dmg) { this.hp[i] -= dmg; this._crack(i, p, n, res, k < 4); continue; }
      }
      const st = (MAT[mat] || MAT.plaster).st;   // 壁・柱・天井・床は 割れて ばらばらの大きさの破片になる(大きな箱のまま飛ばない)
      // dent の物(車の板など)は 箱のまま 飛ばさず、暗い色の 小さな かけらに 砕く(赤い箱が 山にならない)
      const core = st || b.dent || d < r * (opt.core || 0.55) || this.state[i] === ST_RUBBLE || mat === 'lamp' || mat === 'screen' || mat === 'led';
      if (b.dent) this._dentDark(i, 0.55);
      this._count(i, res);
      if (core) this._pulverize(i, p, n, opt.power || 1);
      else {
        // はじけ飛ぶ: 面の向き + 外向き + 少し上
        _v.set(this.cx[i] - p.x, this.cy[i] - p.y, this.cz[i] - p.z); const L = _v.length() || 1; _v.multiplyScalar(1 / L);
        const pw = (opt.power || 1) * (2.1 + Math.random() * 2.6) / Math.max(0.6, (MAT[mat] || MAT.plaster).heavy);
        this._toDyn(i, (n.x * 1.1 + _v.x) * pw, (n.y * 1.1 + _v.y) * pw + 1.2, (n.z * 1.1 + _v.z) * pw, 9);
      }
    }
    { const seen = {}; for (let k = 0; k < cand.length; k++) { const bid = this.body[cand[k][1]], b = this.bodies[bid]; if (!b.detach || b._off || seen[bid]) continue; seen[bid] = 1; if (b.tot && b.gone >= b.tot * b.detach) { this._detachBody(bid, n); res.detach = (res.detach || 0) + 1; } } }
    if (res.n) this.dirty = true;
    if (!opt.noFlash) { for (let k = 0; k < cand.length && fl.length < 56; k++) fl.push(cand[k][1]); this._flash(fl); }
    return res;
  },
  // 当たった物が 一瞬 白く光って ぷくっと ふくらむ(手ごたえ)。0.09秒で もどる。見た目だけ
  _flash(ids) {
    const F = this._fl || (this._fl = []); if (!this._flOn || this._flOn.length !== this.N) this._flOn = new Uint8Array(this.N);
    for (const i of ids) {
      if (this.state[i] !== ST_STATIC || this.bodies[this.body[i]].shatter) continue;
      if (this._flOn[i]) { for (const f of F) if (f.i === i) f.t = FLASH_T; continue; }
      if (F.length >= 96) break;
      this._flOn[i] = 1; F.push({ i, t: FLASH_T });
    }
    this._stepFlash(0);
  },
  _stepFlash(dt) {
    const F = this._fl; if (!F || !F.length) return;
    for (let k = F.length - 1; k >= 0; k--) {
      const f = F[k], i = f.i; f.t -= dt;
      const m = this.groupMesh[this.grpOf[i]]; if (!m) { F.splice(k, 1); continue; }
      const live = this.state[i] === ST_STATIC;
      if (f.t <= 0 || !live) {
        this._flOn[i] = 0; F[k] = F[F.length - 1]; F.pop();
        _c.setRGB(this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]); m.setColorAt(this.slot[i], _c); m.instanceColor.needsUpdate = true;
        if (live) this._writeStatic(i);
        continue;
      }
      const e = f.t / FLASH_T, w = e * 0.75;   // 白さ(はじめ強く)
      _c.setRGB(this.col[i * 3] + (1.4 - this.col[i * 3]) * w, this.col[i * 3 + 1] + (1.35 - this.col[i * 3 + 1]) * w, this.col[i * 3 + 2] + (1.25 - this.col[i * 3 + 2]) * w);
      m.setColorAt(this.slot[i], _c); m.instanceColor.needsUpdate = true;
      const sc = 1 + 0.08 * Math.sin(e * Math.PI);   // ぷくっと
      _m.compose(_p.set(this.ox[i], this.oy[i], this.oz[i]), (this._dqs && this._dqs[i]) || _q.identity(), _s.set(this.ux[i] * 2 * sc, this.uy[i] * 2 * sc, this.uz[i] * 2 * sc));
      m.setMatrixAt(this.slot[i], _m); m.instanceMatrix.needsUpdate = true;
    }
  },
  // ひび: 色を少し暗く・小さなかけらを散らす
  _crack(i, p, n, res, chips) {
    const mat = this.mat[i], M = MAT[mat] || MAT.plaster;
    res.chip++; res.pts += Math.round(M.pts * 0.3); res.byMat[mat] = (res.byMat[mat] || 0) + 1;
    const bn = this.bodies[this.body[i]].name; if (bn === 'pillar') res.pillar = (res.pillar || 0) + 1;
    this._bodySnd(i, res);
    const dentB = this.bodies[this.body[i]].dent;
    for (let c = 0; c < 3; c++) this.col[i * 3 + c] *= dentB ? 0.7 : 0.8;   // へこんだ板は ぐっと暗く(影になって つぶれて見える)
    if (dentB) this._dent(i, n);
    const m = this.groupMesh[this.grpOf[i]]; _c.setRGB(this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]); m.setColorAt(this.slot[i], _c); m.instanceColor.needsUpdate = true;
    if (!chips) return;
    const cnt = M.st ? 4 : 3, isGlass = mat === 'screen';   // 1発ごとに かけらを 多めに(手ごたえ)
    for (let k = 0; k < cnt; k++) {
      _w.set(Math.max(this.cx[i] - this.hx[i], Math.min(p.x, this.cx[i] + this.hx[i])), Math.max(this.cy[i] - this.hy[i], Math.min(p.y, this.cy[i] + this.hy[i])), Math.max(this.cz[i] - this.hz[i], Math.min(p.z, this.cz[i] + this.hz[i])));
      const sp = 1.5 + Math.random() * 3, s = 0.02 + Math.random() * 0.05;
      this._frag(isGlass ? this.shards : this.frags, _w, n.x * sp + (Math.random() - 0.5) * 2, n.y * sp + Math.random() * 2 + 0.3, n.z * sp + (Math.random() - 0.5) * 2, s, s * 0.6, s * 0.8, isGlass ? null : i, 2.5 + Math.random() * 2);
    }
  },
  // へこみ: 撃たれた向きへ 少し 押しこみ、少し かたむける(1発ごとに 板が ゆがんで いくのが 見える)。見た目だけ(当たり・支えは そのまま)
  _dent(i, n) {
    const ext = Math.min(this.ux[i], this.uy[i], this.uz[i]), lim = Math.min(0.09, 0.03 + ext * 0.8), k = 0.018 + Math.random() * 0.022;
    let dx = this.ox[i] - this.cx[i] - n.x * k, dy = this.oy[i] - this.cy[i] - n.y * k - 0.006, dz = this.oz[i] - this.cz[i] - n.z * k;
    const L = Math.hypot(dx, dy, dz); if (L > lim) { dx *= lim / L; dy *= lim / L; dz *= lim / L; }
    this.ox[i] = this.cx[i] + dx; this.oy[i] = this.cy[i] + dy; this.oz[i] = this.cz[i] + dz;
    const q = this._dqs[i] || (this._dqs[i] = new THREE.Quaternion());
    if (q.w > 0.985) { _dq.setFromEuler(_de.set((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.2)); q.multiply(_dq); }
    this._writeStatic(i);
  },
  // へこんだ板の色を 暗くする(1回だけ)。外れて落ちる・砕けるときに 使う
  _dentDark(i, k) {
    if (!this._dk) this._dk = new Uint8Array(this.N); if (this._dk[i]) return; this._dk[i] = 1;
    for (let c = 0; c < 3; c++) this.col[i * 3 + c] *= k;
    const m = this.groupMesh[this.grpOf[i]]; _c.setRGB(this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]); m.setColorAt(this.slot[i], _c); m.instanceColor.needsUpdate = true;
  },
  // 部品が 外れる(detach の物): その物の かたまりが 決めた割合 こわれたら、のこりも まとめて 落ちる(ドア・ボンネット・バンパーなど)
  _detachBody(bid, n) {
    const b = this.bodies[bid]; if (b._off) return; b._off = true;
    for (let i = 0; i < this.N; i++) if (this.body[i] === bid && this.state[i] === ST_STATIC) this._toDyn(i, n.x * 1.2 + (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.8, n.z * 1.2 + (Math.random() - 0.5) * 0.6, 2.5);
  },
  _count(i, res) {
    const mat = this.mat[i], M = MAT[mat] || MAT.plaster;
    res.n++; res.pts += M.pts; res.byMat[mat] = (res.byMat[mat] || 0) + 1;
    res.maxHeavy = Math.max(res.maxHeavy, M.heavy * this.ux[i] * this.uy[i] * this.uz[i] * 8);
    if (this.state[i] === ST_STATIC && this.cnt[i]) { this._gone(i); res.cnt++; }
    if (mat === 'lamp' && this.state[i] === ST_STATIC) { this.lampsAlive--; res.lamp++; }
    const bn = this.bodies[this.body[i]].name; if (bn === 'pillar') res.pillar = (res.pillar || 0) + 1; else if (bn === 'rack') res.rack = (res.rack || 0) + 1;
    this._bodySnd(i, res);
  },
  // 物ごとの音: body の snd(当たるたび)・once(最初の1回だけ。車の警報など)
  _bodySnd(i, res) {
    const b = this.bodies[this.body[i]];
    if (b.snd) res.bsnd = b.snd;
    if (b.once && !b._done) { b._done = true; res.once = b.once; }
  },
  // ガラス(shatter の物)は 2段: 1発目は ひび(白っぽくなる)、2発目で 細かく割れて飛ぶ
  _shatterBody(bid, p, n, res) {
    const b = this.bodies[bid];
    if (b._crackShot === this._shotId) return;   // 同じ1発の中で 2度は数えない
    const ids = [];
    for (let i = 0; i < this.N; i++) if (this.body[i] === bid && this.state[i] !== ST_GONE && this.state[i] !== ST_DYN) ids.push(i);
    if (!ids.length) return;
    if (!b.cracked && ids.length > 3 && b.crack !== false) {   // 小さいグラス(かたまり 3つまで)と crack: false の物(車の窓)は 1発で割れる
      b.cracked = true; b._crackShot = this._shotId; b._tot = ids.length;
      res.chip++; res.crackGlass = (res.crackGlass || 0) + 1; res.byMat.glass = (res.byMat.glass || 0) + 1; this._bodySnd(ids[0], res);
      {   // ひびの貼り紙: 当たった所に いちばん近い かたまりと、板の 大きさ(ひびが 板から はみ出さない)
        let ci = ids[0], bd = 1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
        for (const i of ids) { const dx = this.cx[i] - p.x, dy = this.cy[i] - p.y, dz = this.cz[i] - p.z, dd = dx * dx + dy * dy + dz * dz; if (dd < bd) { bd = dd; ci = i; } x0 = Math.min(x0, this.cx[i] - this.hx[i]); x1 = Math.max(x1, this.cx[i] + this.hx[i]); y0 = Math.min(y0, this.cy[i] - this.hy[i]); y1 = Math.max(y1, this.cy[i] + this.hy[i]); z0 = Math.min(z0, this.cz[i] - this.hz[i]); z1 = Math.max(z1, this.cz[i] + this.hz[i]); }
        const e = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => b - a);   // 大きい2つ = 板の 縦と横
        res.glassCrack = { x: p.x, y: p.y, z: p.z, nx: n.x, ny: n.y, nz: n.z, ci, size: Math.max(0.25, Math.min(1.1, e[1] * 1.15)) };
      }
      for (const i of ids) {   // ひび: 白っぽく くもる
        const m = this.groupMesh[this.grpOf[i]];
        for (let c = 0; c < 3; c++) this.col[i * 3 + c] = this.col[i * 3 + c] * 0.45 + 0.55 * (0.82 + Math.random() * 0.18);
        _c.setRGB(this.col[i * 3], this.col[i * 3 + 1], this.col[i * 3 + 2]); m.setColorAt(this.slot[i], _c); m.instanceColor.needsUpdate = true;
      }
      for (let k = 0; k < 4; k++) this._frag(this.shards, p, n.x * 2 + (Math.random() - 0.5) * 2, n.y * 2 + Math.random() * 1.5, n.z * 2 + (Math.random() - 0.5) * 2, 0.015 + Math.random() * 0.03, 0.004, 0.015 + Math.random() * 0.03, null, 1.8);
      return;
    }
    // 2発目から: 当たった所のまわり(半径 0.6m)が 細かく割れる。のこりが 3割より少なくなったら ぜんぶ割れる(大きなガラスは 少しずつ)
    b._tot = b._tot || ids.length;
    let hitIds = ids.filter((i) => { const dx = this.cx[i] - p.x, dy = this.cy[i] - p.y, dz = this.cz[i] - p.z; return dx * dx + dy * dy + dz * dz < 0.36; });
    if (b.whole || !hitIds.length || ids.length - hitIds.length < b._tot * 0.3) hitIds = ids;   // whole = 1か所に当たると 板ぜんぶが 割れる(ケースのガラス)
    b._crackShot = this._shotId; b.broken = true;   // 割れはじめた(ひびの模様を すぐ消す)
    { let gx = 0, gy = 0, gz = 0; for (const i of hitIds) { gx += this.cx[i]; gy += this.cy[i]; gz += this.cz[i]; } const L = (res.glitter = res.glitter || []); if (L.length < 4) L.push([gx / hitIds.length, gy / hitIds.length, gz / hitIds.length, hitIds.length]); }   // きらきら(game2 が 光の粒を 出す)
    const per = Math.max(2, Math.min(14, Math.round(170 / hitIds.length)));   // 破片は 1回で 140個くらいまで(重くしない)
    for (const i of hitIds) {
      this._count(i, res); res.glass++;
      this.state[i] = ST_GONE; this._hide(i);
      const sz = Math.min(0.08, Math.max(0.025, Math.max(this.hx[i], this.hy[i], this.hz[i]) * 0.9));
      for (let k = 0; k < per; k++) {
        _w.set(this.cx[i] + (Math.random() - 0.5) * 2 * this.hx[i], this.cy[i] + (Math.random() - 0.5) * 2 * this.hy[i], this.cz[i] + (Math.random() - 0.5) * 2 * this.hz[i]);
        _v.subVectors(_w, p); const L = _v.length() || 1;
        const sp = (2.5 + Math.random() * 3) / (0.6 + L * 0.5);
        this._frag(this.shards, _w, (n.x * 0.7 + _v.x / L * 0.6) * sp, (n.y * 0.7 + _v.y / L * 0.6) * sp + 0.8, (n.z * 0.7 + _v.z / L * 0.6) * sp, sz * (0.4 + Math.random() * 0.8), 0.004, sz * (0.4 + Math.random() * 0.8), null, 2.5);
      }
    }
  },
  // 粉々: その場で消して 破片を出す
  _pulverize(i, p, n, power) {
    this.state[i] = ST_GONE; this._hide(i);
    const vol = this.ux[i] * this.uy[i] * this.uz[i] * 8, st = (MAT[this.mat[i]] || {}).st;
    const cnt = st ? Math.max(3, Math.min(9, Math.round(3 + vol * 60))) : Math.max(2, Math.min(7, Math.round(2 + vol * 150)));
    const isGlass = this.mat[i] === 'lamp' || this.mat[i] === 'screen';
    const dim = Math.cbrt(vol);
    for (let k = 0; k < cnt; k++) {
      _w.set(this.cx[i] + (Math.random() - 0.5) * this.hx[i], this.cy[i] + (Math.random() - 0.5) * this.hy[i], this.cz[i] + (Math.random() - 0.5) * this.hz[i]);
      const sp = (1.5 + Math.random() * 4) * power;
      // 大小まぜる: 大きいかけら少し・小さいかけら多め
      const big = k === 0 && st, s = Math.min(st ? 0.24 : 0.14, Math.max(0.02, dim * (big ? 0.45 + Math.random() * 0.2 : 0.12 + Math.random() * 0.3)));
      const mt = this.mat[i], vx = n.x * sp + (Math.random() - 0.5) * 3, vy = n.y * sp + Math.random() * 2.5 + 0.3, vz = n.z * sp + (Math.random() - 0.5) * 3;
      if (mt === 'wood') { const ws = Math.min(0.085, s); this._frag(this.frags, _w, vx, vy * 1.1, vz, ws * (1.5 + Math.random() * 1.1), ws * (0.2 + Math.random() * 0.15), ws * (0.35 + Math.random() * 0.25), i, 3.5 + Math.random() * 3); }   // 木: 細長い 板切れ・木くず
      else if (mt === 'plastic' || mt === 'fabric' || mt === 'paper') this._frag(this.frags, _w, vx * 0.8, vy, vz * 0.8, s * (0.8 + Math.random() * 0.9), s * 0.16, s * (0.7 + Math.random() * 0.8), i, 3 + Math.random() * 2.5);   // うすい かけら(ひらひら)
      else this._frag(isGlass ? this.shards : this.frags, _w, vx, vy, vz,
        s * (0.6 + Math.random() * 0.8), s * (0.35 + Math.random() * 0.6), s * (0.5 + Math.random() * 0.8), isGlass ? null : i, 3.5 + Math.random() * 3);
    }
  },
  // 破片を1つ(上限で古いものから)
  _frag(o, pos, vx, vy, vz, sx, sy, sz, ci, life) {
    const k = o.next; o.next = (o.next + 1) % o.n;
    o.p[k * 3] = pos.x; o.p[k * 3 + 1] = pos.y; o.p[k * 3 + 2] = pos.z;
    o.v[k * 3] = vx; o.v[k * 3 + 1] = vy; o.v[k * 3 + 2] = vz;
    o.w[k * 3] = (Math.random() - 0.5) * 20; o.w[k * 3 + 1] = (Math.random() - 0.5) * 20; o.w[k * 3 + 2] = (Math.random() - 0.5) * 20;
    o.s[k * 3] = sx; o.s[k * 3 + 1] = sy; o.s[k * 3 + 2] = sz;
    o.q[k].setFromEuler(_e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6));
    o.life[k] = life; o.rest[k] = 0;
    if (ci != null) { _c.setRGB(this.col[ci * 3] * 0.92, this.col[ci * 3 + 1] * 0.92, this.col[ci * 3 + 2] * 0.92); o.mesh.setColorAt(k, _c); o.mesh.instanceColor.needsUpdate = true; }
    o.any = true;
  },

  // ---------- 落ちる・飛ぶ ----------
  _toDyn(i, vx, vy, vz, spin) {
    const wasStatic = this.state[i] === ST_STATIC;
    if (wasStatic && this.cnt[i]) this._gone(i);
    if (wasStatic && this.mat[i] === 'lamp') this.lampsAlive--;
    this.state[i] = ST_DYN;
    if (wasStatic && this.bodies[this.body[i]].dent) this._dentDark(i, 0.55);   // 外れた車の板は 暗く(つぶれた鉄の色)
    if (this.mat[i] === 'lamp' || this.mat[i] === 'screen' || this.mat[i] === 'led') {   // 落ちた照明・画面は 消える(暗い色に)
      const m = this.groupMesh[this.grpOf[i]]; _c.setRGB(0.12, 0.12, 0.13); m.setColorAt(this.slot[i], _c); m.instanceColor.needsUpdate = true;
    }
    const d = this._dynRec(i);
    d.p.set(this.cx[i], this.cy[i], this.cz[i]); d.v.set(vx, vy, vz);
    if (this._dqs && this._dqs[i]) { d.q.copy(this._dqs[i]); if (wasStatic) d.p.set(this.ox[i], this.oy[i], this.oz[i]); }   // へこんだ形のまま 飛ぶ
    d.w.set((Math.random() - 0.5) * spin, (Math.random() - 0.5) * spin, (Math.random() - 0.5) * spin);
    d.rest = 0; d.t = 0; d.bounces = 0;
    this.dirty = true;
    if (this.dyn.length > this.dynMax) {   // 多すぎ: いちばん古い物を 粉にして消す
      const old = this.dyn.shift(); old.dead = true;
      if (this.state[old.i] === ST_DYN) { this.state[old.i] = ST_GONE; this._hide(old.i); if (this.events && this.events.onPoof) this.events.onPoof(old.p, this.mat[old.i]); }
    }
  },
  _dynRec(i) {
    const d = { i, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), rest: 0, t: 0, dead: false };
    this.dyn.push(d); return d;
  },
  // 着地の高さ: 足もとの範囲(x0..x1, z0..z1)で、bottom より下にある いちばん高い面
  _groundAt(x0, z0, x1, z1, bottom, self) {
    let g = -0.3;   // 床の下地(こわれない)
    if (x0 < -4.4 || x1 > 4.4 || z1 > 1.0 || z0 < -14.2) g = -8;   // 部屋の外は 下まで落ちる
    const [a, b, c, d] = this._cellRange(x0, z0, x1, z1);
    for (let gx = a; gx <= b; gx++) for (let gz = c; gz <= d; gz++) for (const j of this.grid[gx * GD + gz]) {
      if (j === self) continue;
      const s = this.state[j]; if (s !== ST_STATIC && s !== ST_RUBBLE) continue;
      const top = this.cy[j] + this.hy[j];
      if (top > bottom + 0.06 || top <= g) continue;
      if (this.cx[j] + this.hx[j] < x0 || this.cx[j] - this.hx[j] > x1 || this.cz[j] + this.hz[j] < z0 || this.cz[j] - this.hz[j] > z1) continue;
      g = top;
    }
    return g;
  },

  step(dt) {
    const G = 9.8 * 1.35;   // 少し重め(重さのある落ち方)
    let landBudget = 6;
    for (let k = this.dyn.length - 1; k >= 0; k--) {
      const d = this.dyn[k]; if (d.dead) { this.dyn.splice(k, 1); continue; }
      const i = d.i;
      d.t += dt;
      d.v.y -= G * dt;
      d.p.addScaledVector(d.v, dt);
      const wl = d.w.length();
      if (wl > 1e-4) { _ax.copy(d.w).multiplyScalar(1 / wl); _q.setFromAxisAngle(_ax, wl * dt); d.q.premultiply(_q); }
      // 回った箱の 当たりの大きさ
      _m.makeRotationFromQuaternion(d.q); const e = _m.elements;
      const ux = this.ux[i], uy = this.uy[i], uz = this.uz[i];
      const hx = Math.abs(e[0]) * ux + Math.abs(e[4]) * uy + Math.abs(e[8]) * uz;
      const hy = Math.abs(e[1]) * ux + Math.abs(e[5]) * uy + Math.abs(e[9]) * uz;
      const hz = Math.abs(e[2]) * ux + Math.abs(e[6]) * uy + Math.abs(e[10]) * uz;
      const bottom = d.p.y - hy;
      const g = this._groundAt(d.p.x - hx * 0.6, d.p.z - hz * 0.6, d.p.x + hx * 0.6, d.p.z + hz * 0.6, bottom + Math.max(0, -d.v.y * dt) + 0.02, i);
      if (bottom <= g) {
        const imp = -d.v.y;
        d.p.y = g + hy;
        if (imp > 2.2 && d.bounces < 3) {
          d.bounces++;
          d.v.y = imp * 0.22; d.v.x *= 0.55; d.v.z *= 0.55; d.w.multiplyScalar(0.5);
          if (landBudget > 0 && this.events && this.events.onLand) { landBudget--; this.events.onLand(d.p, imp, this.mat[i], ux * uy * uz * 8, i, d); }
          if (d.dead) { this.dyn.splice(k, 1); continue; }
        } else {
          d.v.y = 0; const f = Math.max(0, 1 - 7 * dt); d.v.x *= f; d.v.z *= f; d.w.multiplyScalar(Math.max(0, 1 - 9 * dt));
          if (d.v.lengthSq() < 0.09 && d.w.lengthSq() < 0.5) d.rest += dt; else d.rest = 0;
        }
      }
      this.cx[i] = d.p.x; this.cy[i] = d.p.y; this.cz[i] = d.p.z; this.hx[i] = hx; this.hy[i] = hy; this.hz[i] = hz;
      const m = this.groupMesh[this.grpOf[i]];
      _m.compose(d.p, d.q, _s.set(ux * 2, uy * 2, uz * 2)); m.setMatrixAt(this.slot[i], _m); m.instanceMatrix.needsUpdate = true;
      if (d.p.y < -6 || d.t > 12) { this.state[i] = ST_GONE; this._hide(i); this.dyn.splice(k, 1); continue; }
      if (d.rest > 0.25) {   // 止まった: がれきになる(撃てる・上に物が積もる)
        this.state[i] = ST_RUBBLE; this._gridAdd(i);
        (this._rq || (this._rq = []))[i] = d.q;
        (this._rub || (this._rub = [])).push(i);
        this.dyn.splice(k, 1);
      }
    }
    this._stepFlash(dt);
    this._stepCollapse(dt);
    this._stepSink(dt);
    this._resettle();
    this._nearFade(dt);
    this._stepFrags(this.frags, dt, false);
    this._stepFrags(this.shards, dt, true);
  },
  // カメラの すぐ近く(NEAR_FADE m より近い)に 来た 飛ぶ物・がれきは、小さく うすくして 消す(手前で 画面を ふさがない)
  _nearDist(i, c) {
    const dx = Math.max(0, Math.abs(this.cx[i] - c.x) - this.hx[i]), dy = Math.max(0, Math.abs(this.cy[i] - c.y) - this.hy[i]), dz = Math.max(0, Math.abs(this.cz[i] - c.z) - this.hz[i]);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  },
  _nearFade(dt) {
    const c = this.camPos; if (!c) return;
    const F = this._fd || (this._fd = []);
    for (let k = this.dyn.length - 1; k >= 0; k--) {
      const d = this.dyn[k]; if (d.dead || this._nearDist(d.i, c) > NEAR_FADE) continue;
      d.dead = true; this.dyn.splice(k, 1); F.push({ i: d.i, p: d.p.clone(), q: d.q.clone(), t: 0 });
    }
    const R = this._rub;
    if (R) for (let k = R.length - 1; k >= 0; k--) {
      const i = R[k]; if (this.state[i] !== ST_RUBBLE) continue;
      const nd = this._nearDist(i, c);
      if (nd > NEAR_FADE && !(nd < NEAR_BIG && Math.max(this.ux[i], this.uy[i], this.uz[i]) >= 0.16)) continue;   // 大きな かけら(30cm 角より大きい)は 少し遠くても 止まったら 消す
      this.state[i] = ST_DYN; R[k] = R[R.length - 1]; R.pop();
      F.push({ i, p: new THREE.Vector3(this.cx[i], this.cy[i], this.cz[i]), q: ((this._rq && this._rq[i]) || new THREE.Quaternion()).clone(), t: 0 });
    }
    for (let k = F.length - 1; k >= 0; k--) {
      const f = F[k], i = f.i; f.t += dt;
      const m = this.groupMesh[this.grpOf[i]];
      if (f.t >= 0.3 || this.state[i] === ST_GONE) { if (this.state[i] !== ST_GONE) { this.state[i] = ST_GONE; this._hide(i); } F[k] = F[F.length - 1]; F.pop(); continue; }
      const sc = 1 - f.t / 0.3;
      _m.compose(f.p, f.q, _s.set(this.ux[i] * 2 * sc, this.uy[i] * 2 * sc, this.uz[i] * 2 * sc)); m.setMatrixAt(this.slot[i], _m); m.instanceMatrix.needsUpdate = true;
    }
  },
  // がれきの 下の物が 消えたら もう一度 落とす(宙に 浮いたまま 残さない)。1コマに 少しずつ 調べる
  _resettle() {
    const R = this._rub; if (!R || !R.length) return;
    for (let n = Math.min(R.length, 400); n > 0; n--) {
      if (this._rubK >= R.length) this._rubK = 0;
      const k = this._rubK, i = R[k];
      if (this.state[i] !== ST_RUBBLE) { R[k] = R[R.length - 1]; R.pop(); continue; }
      this._rubK++;
      const bottom = this.cy[i] - this.hy[i]; if (bottom < 0.06) continue;
      const g = this._groundAt(this.cx[i] - this.hx[i] * 0.6, this.cz[i] - this.hz[i] * 0.6, this.cx[i] + this.hx[i] * 0.6, this.cz[i] + this.hz[i] * 0.6, bottom + 0.02, i);
      if (g > bottom - 0.08) continue;
      this.state[i] = ST_DYN;
      const d = this._dynRec(i); d.p.set(this.cx[i], this.cy[i], this.cz[i]); d.v.set(0, -0.2, 0); if (this._rq[i]) d.q.copy(this._rq[i]);
      d.w.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2); d.rest = 0; d.t = 0; d.bounces = 2;
    }
  },
  _stepFrags(o, dt, glass) {
    if (!o.any) return;
    let any = false; const G = 9.8 * 1.2;
    for (let k = 0; k < o.n; k++) {
      if (o.life[k] <= 0) continue;
      any = true;
      o.life[k] -= dt;
      const k3 = k * 3;
      if (o.life[k] <= 0) { _m.makeScale(0, 0, 0); o.mesh.setMatrixAt(k, _m); continue; }
      if (this.camPos && o.life[k] > 0.25) { const ex = o.p[k3] - this.camPos.x, ey = o.p[k3 + 1] - this.camPos.y, ez = o.p[k3 + 2] - this.camPos.z; if (ex * ex + ey * ey + ez * ez < NEAR_FADE * NEAR_FADE) { o.life[k] = 0.25; o.rest[k] = 0; } }   // カメラの すぐ前の 破片は すぐ消す
      if (o.rest[k] && o.life[k] > 0.4) continue;   // 床で止まった破片は 動かさない(軽く)
      o.v[k3 + 1] -= G * dt;
      o.p[k3] += o.v[k3] * dt; o.p[k3 + 1] += o.v[k3 + 1] * dt; o.p[k3 + 2] += o.v[k3 + 2] * dt;
      if (o.p[k3 + 1] < o.s[k3 + 1] * 0.5) {   // 床
        o.p[k3 + 1] = o.s[k3 + 1] * 0.5;
        if (o.v[k3 + 1] < -1.5 && this.events && this.events.onTinkle && Math.random() < 0.08) this.events.onTinkle(glass);
        o.v[k3 + 1] *= -0.25; o.v[k3] *= 0.6; o.v[k3 + 2] *= 0.6; o.w[k3] *= 0.5; o.w[k3 + 1] *= 0.5; o.w[k3 + 2] *= 0.5;
        if (Math.abs(o.v[k3 + 1]) < 0.4 && o.v[k3] * o.v[k3] + o.v[k3 + 2] * o.v[k3 + 2] < 0.1) o.rest[k] = 1;
      }
      _v.set(o.w[k3], o.w[k3 + 1], o.w[k3 + 2]); const wl = _v.length();
      if (wl > 0.01) { _q.setFromAxisAngle(_v.multiplyScalar(1 / wl), wl * dt); o.q[k].premultiply(_q); }
      const sc = Math.min(1, o.life[k] / 0.4);
      _m.compose(_p.set(o.p[k3], o.p[k3 + 1], o.p[k3 + 2]), o.q[k], _s.set(o.s[k3] * sc, o.s[k3 + 1] * sc, o.s[k3 + 2] * sc));
      o.mesh.setMatrixAt(k, _m);
    }
    o.mesh.instanceMatrix.needsUpdate = true;
    o.any = any;
  },

  // 着地した重い物が 下の物を少し壊す(連鎖)
  ratio() { return this.total ? Math.min(1, this.destroyed / this.total) : 0; },
  // 1つ壊れた(数える物): 全体・エリア・物ごと
  _gone(i) { if (this.counted[i]) return; this.counted[i] = 1; this.destroyed++; this.adest[this.areaOf[i]]++; const b = this.bodies[this.body[i]]; b.gone++; if (b.tg) this.tgGone[b.tg]++; },
  areaRatio(a) { return this.atot[a] ? Math.min(1, this.adest[a] / this.atot[a]) : 1; },
  // 目標の物(body の target)。のこりの数
  // ▼でない大きな物(棚・壁の板など)は 24個 こわせば こわれた とする(大きな物を 何十発も 撃たせない)
  // ▼の大きな物も 70個まで(大きすぎる▼で 詰まらない)。かたさを決めた物(車など hpk)は 面の数字のまま
  tgDone(t) { return this.tgTot[t] < 4 || this.tgSkip[t] || this.tgGone[t] >= this.tgNeed(t); },
  tgNeed(t) { const v = this.tgTot[t] * this.tgPct[t]; return this.tgMark[t] ? (this.tgHard && this.tgHard[t] ? v : Math.min(70, v)) : Math.min(24, v); },
  // ▼の物(mark = true)か、物ぜんぶ(mark = false)の のこりの数
  targetsLeft(a, all) { let n = 0; for (const t in this.tgTot) if (this.tgArea[t] === a && (all || this.tgMark[t]) && !this.tgDone(t)) n++; return n; },
  targetsAll(a, all) { let n = 0; for (const t in this.tgTot) if (this.tgArea[t] === a && (all || this.tgMark[t]) && this.tgTot[t] >= 4 && !this.tgSkip[t]) n++; return n; },
  // エリアの のこりを ぜんぶ くずす(クリアの見せ場)。
  //   all = false(途中のエリア): 部屋の かべ・天井・柱は のこす(次の部屋から ふり返っても 何もない所が 見えない)
  //   all = true(最後のエリア): かべ・天井・柱・はりも ぜんぶ、上から順に 0.9秒かけて 崩す。床だけ のこる
  collapseArea(a, from, all, inView) {
    let n = 0;
    if (all) {
      const L = [];
      for (let i = 0; i < this.N; i++) {
        if (this.state[i] !== ST_STATIC) continue;
        const nm = this.bodies[this.body[i]].name, iv = inView ? inView(this.cx[i], this.cy[i], this.cz[i]) : 1;
        if (nm === 'floorSlab') continue;
        // 床: 最後のエリアの床は のこす。ほかのエリアの床の 上の板(カーペットなど)は、見えている所だけ 消して 下のコンクリートに そろえる(手前に色の帯が のこらない)
        if (nm === 'floor') { if (this.areaOf[i] === a || !iv) continue; L.push([1 + Math.random() * 0.6, i, 0]); continue; }
        L.push([-(this.cy[i] + this.hy[i]) + Math.random() * 1.8, i, iv]);
      }
      L.sort((p, q) => p[0] - q[0]);
      this._cq = { L, k: 0, t: 0, dur: 0.9, from: from.clone() }; this._dynMax0 = this.dynMax; this.dynMax = Math.round(this.dynMax * 2.2);
      this.dirty = true;
      return L.length;
    }
    for (let i = 0; i < this.N; i++) {
      if (this.state[i] !== ST_STATIC || this.areaOf[i] !== a) continue;
      const b = this.bodies[this.body[i]];
      if (b.fixed || b.opensTo != null || !this.cnt[i] || SHELL.test(b.name)) continue;
      if (Math.random() < 0.4) { this.state[i] = ST_GONE; this._hide(i); if (this.cnt[i]) this._gone(i); if (this.events && this.events.onPoof && Math.random() < 0.3) this.events.onPoof(_w.set(this.cx[i], this.cy[i], this.cz[i]), this.mat[i]); }
      else { const dx = this.cx[i] - from.x, dz = this.cz[i] - from.z, L = Math.hypot(dx, dz) || 1; const k = 1.5 + Math.random() * 2.5; this._toDyn(i, dx / L * k + (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2.5, dz / L * k + (Math.random() - 0.5) * 1.5, 8); }
      n++;
    }
    if (n) this.dirty = true;
    return n;
  },
  // 最後の大崩れを 少しずつ 進める(1コマに 上から順に)。カメラに 近い物は 落ちて がれきに、遠い物は ほこりに
  _stepCollapse(dt) {
    const Q = this._cq; if (!Q) return;
    Q.t += dt;
    const upto = Math.min(Q.L.length, Math.ceil(Q.L.length * Math.min(1, Q.t / Q.dur)));
    let poof = 6;
    for (; Q.k < upto; Q.k++) {
      const i = Q.L[Q.k][1]; if (this.state[i] !== ST_STATIC) continue;
      const dx = this.cx[i] - Q.from.x, dz = this.cz[i] - Q.from.z, D = Math.hypot(dx, dz) || 1;
      if (this.cnt[i]) this._gone(i);
      if (Q.L[Q.k][2] && this.dyn.length < this.dynMax - 10 && Math.random() < 0.8) {
        const k = 0.6 + Math.random() * 1.6;
        this._toDyn(i, dx / D * k + (Math.random() - 0.5) * 1.2, -0.5 - Math.random() * 1.5, dz / D * k + (Math.random() - 0.5) * 1.2, 4);
      } else {
        if (this.mat[i] === 'lamp') this.lampsAlive--;
        this.state[i] = ST_GONE; this._hide(i);
        if (Q.L[Q.k][2] && poof > 0 && Math.random() < 0.15 && this.events && this.events.onPoof) { poof--; this.events.onPoof(_w.set(this.cx[i], this.cy[i], this.cz[i]), this.mat[i]); }
      }
    }
    this.dirty = true;
    if (Q.k >= Q.L.length) this._cq = null;
  },
  // 大崩れが おわったら 落ちる物の 上限を もどす
  endFinale() { if (this._dynMax0) { this.dynMax = this._dynMax0; this._dynMax0 = 0; } },
  // がれきを 床に 沈めて 消す。upto = このエリア番号まで(all なら ぜんぶ)。dur 秒の間 つづく(後から 落ちてきた物も 沈む)
  startSink(upto, all, dur) {
    this._sink = { upto, all: !!all, t: 0, dur: dur || 4, dust: 0 };
    if (!this._sd || this._sd.length !== this.N) { this._sd = new Float32Array(this.N); for (let i = 0; i < this.N; i++) this._sd[i] = Math.random() * 0.9; }
  },
  sinking() { return !!this._sink; },
  _stepSink(dt) {
    const S = this._sink; if (!S) return;
    S.t += dt;
    if (S.t > S.dur) { this._sink = null; return; }
    const R = this._rub; if (!R) return;
    let dust = S.t > 0.2 ? 3 : 0;
    for (let k = R.length - 1; k >= 0; k--) {
      const i = R[k];
      if (this.state[i] !== ST_RUBBLE) { R[k] = R[R.length - 1]; R.pop(); continue; }
      if (!S.all && this.areaOf[i] > S.upto) continue;
      if (S.t < this._sd[i]) continue;
      const sp = 0.55 + this.hy[i] * 1.6 + Math.max(0, this.cy[i] - this.hy[i]) * 0.9;   // 高い所の物ほど はやく(1.5秒くらいで ぜんぶ)
      this.cy[i] -= sp * dt;
      if (dust > 0 && Math.random() < 0.02 && this.events && this.events.onSinkDust) { dust--; this.events.onSinkDust(_w.set(this.cx[i], 0.05, this.cz[i]), this.mat[i]); }
      if (this.cy[i] + this.hy[i] < -0.04) { this.state[i] = ST_GONE; this._hide(i); R[k] = R[R.length - 1]; R.pop(); continue; }
      const m = this.groupMesh[this.grpOf[i]];
      _m.compose(_p.set(this.cx[i], this.cy[i], this.cz[i]), (this._rq && this._rq[i]) || _q.identity(), _s.set(this.ux[i] * 2, this.uy[i] * 2, this.uz[i] * 2));
      m.setMatrixAt(this.slot[i], _m); m.instanceMatrix.needsUpdate = true;
    }
    // 床の上の 小さな破片も 消していく
    if (S.all || S.t > 0.5) for (const o of [this.frags, this.shards]) for (let k = 0; k < o.n; k++) if (o.life[k] > 0.5 && o.rest[k]) o.life[k] = Math.min(o.life[k], 0.4 + Math.random() * 0.8);
  },
  // 新しいエリアに着いたとき: 飛ばした壁の かけらと、カメラの 手前 r m 以内の かけらを うすくして 消す(手前で 画面を ふさがない)
  clearWall(a, c, r) {
    const F = this._fd || (this._fd = []); let n = 0;
    const far = (i) => { const dx = this.cx[i] - c.x, dz = this.cz[i] - c.z; return Math.hypot(dx, dz) > r; };
    for (let k = this.dyn.length - 1; k >= 0; k--) {
      const d = this.dyn[k], i = d.i; if (d.dead) continue;
      if (this.bodies[this.body[i]].opensTo !== a && far(i)) continue;
      d.dead = true; this.dyn.splice(k, 1); F.push({ i, p: d.p.clone(), q: d.q.clone(), t: 0 }); n++;
    }
    const R = this._rub;
    if (R) for (let k = R.length - 1; k >= 0; k--) {
      const i = R[k]; if (this.state[i] !== ST_RUBBLE) continue;
      if (this.bodies[this.body[i]].opensTo !== a && far(i)) continue;
      this.state[i] = ST_DYN; R[k] = R[R.length - 1]; R.pop();
      F.push({ i, p: new THREE.Vector3(this.cx[i], this.cy[i], this.cz[i]), q: ((this._rq && this._rq[i]) || new THREE.Quaternion()).clone(), t: 0 }); n++;
    }
    if (n) this.dirty = true;
    return n;
  },
  // 次のエリアへの壁(body の opensTo = エリア番号)を はじき飛ばす
  openTo(a, from) {
    let n = 0;
    for (let i = 0; i < this.N; i++) {
      if (this.state[i] !== ST_STATIC) continue;
      const b = this.bodies[this.body[i]]; if (b.opensTo !== a) continue;
      const dx = this.cx[i] - from.x, dz = this.cz[i] - from.z, L = Math.hypot(dx, dz) || 1;
      // 全部 ほこりになって消える(手前に 大きい破片を 残さない)
      if (Math.random() > 0.18) { this.state[i] = ST_GONE; this._hide(i); if (this.events && this.events.onPoof && Math.random() < 0.45) this.events.onPoof(_w.set(this.cx[i], this.cy[i], this.cz[i]), this.mat[i]); }
      else this._toDyn(i, dx / L * (2.5 + Math.random() * 2.5), 1.5 + Math.random() * 2.5, dz / L * (2.5 + Math.random() * 2.5), 10);   // 奥の物を 壊しすぎない 強さ
      n++;
    }
    if (n) this.dirty = true;
    return n;
  },
  randomAlive() {
    for (let k = 0; k < 30; k++) { const i = (Math.random() * this.N) | 0; if (this.state[i] === ST_STATIC && this.cnt[i]) return i; }
    for (let i = 0; i < this.N; i++) if (this.state[i] === ST_STATIC && this.cnt[i]) return i;
    return -1;
  },
  dynCount() { return this.dyn.length; },
  liveFrags() { let n = 0; for (const o of [this.frags, this.shards]) for (let k = 0; k < o.n; k++) if (o.life[k] > 0) n++; return n; },
};
export { ST_STATIC, ST_DYN, ST_RUBBLE, ST_GONE };
