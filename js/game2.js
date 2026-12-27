// 起動と流れ(v2・作り直し)。タイトル → 面えらび → 3・2・1 → 60秒 → 結果。
//   撃つ: タップした所へ光線 → かたまりを削る(World.blast)。空振りなし(何もなければ いちばん近い物を削る)。
//   銃は描かない。照準・弾の筋・火花・ほこり・ゆれ・ヒットストップ・音で「撃った」を出す。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG, QUALITY, HASH, hashValue } from './config.js';
import { Engine } from './engine.js';
import { Input } from './input.js';
import { Fx } from './fx.js';
import { Audio } from './audio.js';
import { Score } from './score.js';
import { UI } from './ui.js';
import { Records } from './records.js';
import { Fallback } from './fallback.js';
import { World, MAT } from './v2/chunks.js';
import { makeKit, PREFABS } from './v2/kit.js';
import { Dust } from './v2/dust.js';
import { Sound } from './v2/sound.js';
import { makeEnvironment, makeBackdrop, triplanarMaterial } from './v2/look.js';
import { STAGES } from './stages2/index.js';

// 画質ごとの重さ(自動で下がる)
Object.assign(QUALITY.high, { bevel: true, shadows: true, shadowSize: 1024, frags: 1100, shards: 320, dyn: 600, dust: 500 });
Object.assign(QUALITY.mid, { bevel: true, shadows: true, shadowSize: 512, frags: 800, shards: 240, dyn: 450, dust: 360 });
Object.assign(QUALITY.low, { bevel: false, shadows: false, shadowSize: 256, frags: 450, shards: 140, dyn: 300, dust: 220 });

const BASE_PREFABS = Object.assign({}, PREFABS);   // 共通の物(面の物で上書きされても戻せるように)
const UP = new THREE.Vector3(0, 1, 0);
const _v = new THREE.Vector3(), _ro = new THREE.Vector3(), _rd = new THREE.Vector3(), _ndc = new THREE.Vector2(), _v2 = new THREE.Vector3();
const hit = { i: -1, t: 0, point: new THREE.Vector3(), normal: new THREE.Vector3() };
const ray = new THREE.Raycaster();
// ★ エリアを クリアする決まり: 見えている物の 何割を こわせば 次へ進めるか(▼の物は いつも ぜんぶ)。ここ1か所で 変える
const CLEAR_ITEMS = 0.8;
// 👹おにモード(★3つの面で あそべる): 時間は 0.6倍・ぜんぶ こわさないと 次へ すすめない・持ちこしは 4秒まで
const ONI_TIME = 0.6, ONI_CARRY = 4, CARRY_NORMAL = 8;
const isOniHash = () => /(^|[#&])oni(&|$)/.test(location.hash);
const SPARK = { metal: 0xffb066, glass: 0xffffff, lamp: 0xffffff, screen: 0x9fd0ff, led: 0x9fffb0 };
// 着弾の 火花と光(素材ごと): n = 火花の数、c = 色、sp = 速さ、st = 光の筋の長さ、g = 光の玉の色、gs = 光の玉の大きさ(m)、tw = きらきら
const HITFX = {
  metal:  { n: 30, c: 0xffa040, sp: 6.5, st: 0.05, g: 0xffb060, gs: 0.9, gr: 1.1, life: 0.5 },
  chrome: { n: 28, c: 0xffd090, sp: 6.5, st: 0.05, g: 0xffe0b0, gs: 0.9, gr: 1.1, life: 0.5 },
  gold:   { n: 28, c: 0xffd060, sp: 6, st: 0.05, g: 0xffd070, gs: 0.9, gr: 1.1, life: 0.55 },
  paint:  { n: 24, c: 0xffa850, sp: 6, st: 0.045, g: 0xffc080, gs: 0.8, gr: 1.1, life: 0.45 },
  glass:  { n: 16, c: 0xe8f6ff, sp: 3.5, st: 0.02, g: 0xd8f0ff, gs: 0.7, tw: 1, life: 0.6 },
  bottle: { n: 14, c: 0xd8ffe8, sp: 3.5, st: 0.02, g: 0xd8fff0, gs: 0.6, tw: 1, life: 0.6 },
  ceramic:{ n: 10, c: 0xfff6ea, sp: 3.5, st: 0.015, g: 0xfff0e0, gs: 0.55, life: 0.4 },
  screen: { n: 26, c: 0x7fc4ff, sp: 5.5, st: 0.045, g: 0x5aa8ff, gs: 1.3, life: 0.45, el: 1 },
  led:    { n: 18, c: 0x9fffb0, sp: 5, st: 0.04, g: 0x8fffb0, gs: 1.0, life: 0.4, el: 1 },
  neon:   { n: 20, c: 0xff8ae0, sp: 5, st: 0.04, g: 0xff70d0, gs: 1.3, life: 0.45, el: 1 },
  lamp:   { n: 26, c: 0xfff4d8, sp: 5, st: 0.04, g: 0xfff0d0, gs: 2.2, life: 0.5, el: 1 },
  wood:   { n: 7, c: 0xffd29a, sp: 3.5, st: 0.02, g: 0xffd8a8, gs: 0.55, life: 0.3 },
  concrete:{ n: 9, c: 0xffe2b0, sp: 4, st: 0.025, g: 0xffe0b8, gs: 0.6, life: 0.3 },
  stone:  { n: 9, c: 0xffe2b0, sp: 4, st: 0.025, g: 0xffe0b8, gs: 0.6, life: 0.3 },
  marble: { n: 10, c: 0xfff2d8, sp: 4, st: 0.025, g: 0xfff0d8, gs: 0.6, life: 0.32 },
  _:      { n: 9, c: 0xfff0d0, sp: 3.8, st: 0.022, g: 0xffe6c0, gs: 0.55, life: 0.3 },
};

const SND = { plaster: 'concrete', concrete: 'concrete', ceil: 'concrete', wood: 'wood', metal: 'metal', plastic: 'plastic', fabric: 'soft', paper: 'paper', carpet: 'debris', glass: 'glass_big', lamp: 'glass_small', screen: 'tv_break', led: 'zap',
  marble: 'marble_crack', stone: 'concrete', gold: 'gold_clang', chrome: 'metal', paint: 'car_crush', rubber: 'soft', ceramic: 'ceramic_break', bottle: 'bottle_break', neon: 'neon' };

export const Game = {
  state: 'boot', stage: null, stageNo: 1, timeLeft: 60, countT: 0, finishT: 0,
  auto: HASH.has('auto'), autoT: 0, demoT: 0, demo: false, acc: 0, last: 0, _loading: false, _frameMs: 0,
  shots: 0, misses: 0, snapped: 0, collapses: 0, _landBudget: 0, _flashT: 0,

  async init() {
    const app = document.getElementById('app');
    if (!Engine.init(app)) { Fallback.show('no-webgl'); window.__game = this; return; }
    const r = Engine.renderer;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.type = THREE.PCFShadowMap;
    Engine.scene.environment = makeEnvironment(r);
    Engine.scene.environmentIntensity = 0.9;
    this.backdrop = makeBackdrop('night'); Engine.scene.add(this.backdrop);
    Engine.scene.fog = new THREE.Fog(0x07080c, 18, 45);
    // 床の下地(こわれない・床に大穴があいても まっ黒にならない)
    this.base = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), triplanarMaterial({ kind: 'concrete', scale: 0.7, rough: 0.95, env: 0.2, grime: 0 }));
    this.base.material.color.set(0x55524c); this.base.rotation.x = -Math.PI / 2; this.base.position.set(0, -0.3, -6); this.base.receiveShadow = true;
    Engine.scene.add(this.base);
    // 天井の照明(影を出す)
    this.spot = new THREE.SpotLight(0xfff1dc, 60, 20, 1.15, 0.85, 1.6);
    this.spot.shadow.bias = -0.0008; this.spot.shadow.normalBias = 0.02; this.spot.shadow.radius = 4;
    Engine.scene.add(this.spot, this.spot.target);
    World.init(Engine.scene, Engine.prof);
    Dust.init(Engine.scene, Engine.prof.dust || 360);
    Fx.init(Engine.scene, document.getElementById('fxLayer'), Engine.prof);
    Audio.init();
    Sound.preload();
    Engine.shakeWeak = Records.shake() === 'weak';
    Input.init(r.domElement);
    Input.onShot = (x, y) => this.shoot(x, y);
    Input.isDead = (x, y) => UI.isDead(x, y);
    this._aim = document.createElement('div');
    this._aim.style.cssText = 'position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:none;z-index:9;opacity:0;transition:opacity .25s;' +
      "background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 44'%3E%3Cg fill='none' stroke='white' stroke-width='2' opacity='.9'%3E%3Ccircle cx='22' cy='22' r='12'/%3E%3Cpath d='M22 2v10M22 32v10M2 22h10M32 22h10'/%3E%3C/g%3E%3Ccircle cx='22' cy='22' r='2' fill='%23ff5a4a'/%3E%3C/svg%3E\") center/contain no-repeat";
    document.body.appendChild(this._aim);
    this._muz = document.createElement('div');
    this._muz.style.cssText = 'position:fixed;left:0;bottom:0;width:240px;height:200px;margin-left:-120px;margin-bottom:-110px;pointer-events:none;z-index:8;opacity:0;mix-blend-mode:screen;background:radial-gradient(closest-side,rgba(255,236,190,.95),rgba(255,170,70,.45) 45%,rgba(255,140,40,0) 100%);';
    document.body.appendChild(this._muz);
    this._vig = document.createElement('div');
    this._vig.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8;opacity:0;background:radial-gradient(ellipse 82% 70% at 50% 50%,rgba(0,0,0,0) 62%,rgba(0,0,0,.6) 100%);';   // 濃さは 面の 明るさで 決める(暗い面は 出さない)
    this._heat = document.createElement('div');
    this._heat.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8;opacity:0;background:radial-gradient(ellipse 84% 70% at 50% 50%,rgba(0,0,0,0) 58%,var(--hc,#ff7a1a) 112%);';   // ふつうの 重ね方(安いスマホでも 軽い・明るい面でも 見える)
    document.body.appendChild(this._vig); document.body.appendChild(this._heat);
    this._heatK = 0; this._heatTier = 0;
    World.events = {
      onRelease: (n, c) => this.onRelease(n, c),
      onLand: (p, speed, mat, vol, i, d) => this.onLand(p, speed, mat, vol, i, d),
      onPoof: (p, mat) => Dust.puff(p, 3, { color: (MAT[mat] || MAT.plaster).dust, size: 0.4, alpha: 0.35 }),
      onSinkDust: (p, mat) => Dust.puff(p, 4, { color: (MAT[mat] || MAT.plaster).dust, size: 0.7, alpha: 0.45, life: 2.4, spread: 0.6, speed: 0.6, up: 0.2 }),
      onTinkle: (glass) => Sound.play(glass ? 'shards' : 'debris', { vol: 0.25, minGap: 0.12, dist: 6 }),
    };
    UI.init({
      onPlay: () => { this._unlock(); Audio.play('ui'); if (STAGES.length === 1 || !Object.keys(Records.allBest()).length) this.startStage(1); else this.toSelect(); },
      onContinue: () => { this._unlock(); this.startStage(1); },
      onBack: () => { Audio.play('ui'); this.toTitle(); },
      onPause: () => this.pause(),
      onGo: () => { if (this.state === 'play' && this._passed && !(this.crumbleT > 0) && !(this.moveT > 0)) { Audio.play('ui'); this._goNext = true; this._checkArea(); } },
      onResume: () => this.resume(),
      onRetry: () => { Audio.play('ui'); this.startStage(this.stageNo, this.oni); },
      onToSelect: () => { Audio.play('ui'); this.toSelect(); },
      onNext: () => { Audio.play('ui'); this.startStage(this.stageNo < STAGES.length ? this.stageNo + 1 : 1, this.oni && Records.stars(STAGES[this.stageNo < STAGES.length ? this.stageNo : 0].id) >= 3); },
      onOni: () => { Audio.play('ui'); this.startStage(this.stageNo, true); },
      onSound: () => { this._unlock(); Audio.setMuted(!Audio.muted); UI.setSound(!Audio.muted); if (!Audio.muted) Audio.play('ui'); },
      onShake: (v) => { Records.setShake(v); Engine.shakeWeak = v === 'weak'; UI.setShake(v); },
      onQuality: (v) => { Records.setQuality(v); UI.setQuality(v); if (v === 'low') { Engine.autoQ = false; Engine.setQuality('low'); this._applyQuality(); } else Engine.autoQ = true; },
    });
    UI.setSound(!Audio.muted); UI.setShake(Records.shake()); UI.setQuality(Records.quality() === 'low' ? 'low' : 'auto');
    document.addEventListener('pointerdown', () => this._unlock(), { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause(); });
    window.__game = { Game: this, Engine, World, Dust, Fx, Audio, Sound, Score, UI, STAGES, THREE };
    if (window.__fbReason === 'timeout') { const fb = document.getElementById('fallback'); if (fb) fb.classList.add('hidden'); window.__fbReason = ''; }
    window.__stats = {};
    this._applyQuality();
    if (HASH.has('play')) await this.startStage(Math.min(STAGES.length, parseInt(hashValue('stage'), 10) || 1));
    else await this.toTitle();
    requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  },
  _unlock() { Audio.unlock(); Sound.decode(); },

  _applyQuality() {
    const p = Engine.prof, r = Engine.renderer;
    r.shadowMap.enabled = !!p.shadows;
    this.spot.castShadow = !!p.shadows;
    this.spot.shadow.mapSize.set(p.shadowSize || 512, p.shadowSize || 512);
    if (this.spot.shadow.map) { this.spot.shadow.map.dispose(); this.spot.shadow.map = null; }
    World.setQuality(p);
    Fx.setQuality(p);
    Engine.scene.traverse((o) => { if (o.material && o.material.needsUpdate !== undefined && o.isMesh) o.material.needsUpdate = true; });
  },

  // ---------- 面を作る ----------
  buildStage(st) {
    for (const k in PREFABS) if (!(k in BASE_PREFABS)) delete PREFABS[k];   // 前の面の物を消す
    Object.assign(PREFABS, BASE_PREFABS, st.props || {});   // その面だけの物(面のファイルに書く)
    World.hpMul = (st.hp || 1) * CONFIG.HP_BASE;   // 面ごとの固さ × 全体の固さ(2026-12-21 少しだけ固く 1.4倍)
    const bk = st.backdrop || 'night';
    if (bk !== this._bk) { this._bk = bk; Engine.scene.remove(this.backdrop); this.backdrop = makeBackdrop(bk); Engine.scene.add(this.backdrop); }
    Engine.scene.fog.color.set((st.light && st.light.bg) || '#07080c');
    const K = makeKit();
    const areas = st.areas || [{ room: st.room, items: st.items, camera: st.camera }];
    areas.forEach((A, a) => {
      K.area = a;
      if (A.room) K.add(A.roomKind || st.roomKind || 'room', 0, 0, 0, A.room);
      if (A.wall) K.add('partition', A.wall.x, A.wall.z, A.wall.rot || 0, Object.assign({ opensTo: a }, A.wall));   // 前のエリアとの間の壁
      for (const it of A.items || []) K.add(it[0], it[1], it[2], it[3] || 0, it[4] || {});
    });
    this.areas = areas;
    World.load(K);
    this._makeMarks();
    this._makeHalos();
    if (this._vig) { const sp = (st.light && st.light.skyPower != null) ? st.light.skyPower : 0.8; this._vig.style.opacity = sp < 0.6 ? 0 : Math.min(0.5, (sp - 0.55) * 1.0).toFixed(2); }
    Engine.setCamera(Object.assign({}, st.camera, areas[0].camera)); Engine.setLight(st.light);
    Engine.camera.near = (st.camera && st.camera.near) || 0.45; Engine.camera.updateProjectionMatrix(); World.camPos = Engine.camera.position;   // カメラに 近すぎる かけらを 消すため   // 目の前まで飛んできた破片で 画面がふさがらないように
    const s = st.spot || {}; this.spot.position.fromArray(s.pos || [0, 3, -5]); this.spot.target.position.fromArray(s.target || [0, 0, -6]);
    this.spot.angle = s.angle || 1.1; this.spotBase = s.power || 60; this.spot.intensity = this.spotBase;
    Dust.clear(); Fx.clear(); Dust.style = st.dust || null;   // 面の dust: { lift, alpha }
    Dust.setScale(Engine.h, Engine.camera.fov);
    this._lightK = 1;
    this.stats0 = { chunks: World.N, bodies: World.bodies.length };
  },
  async toTitle() {
    this.state = 'title'; Input.enabled = false; Engine.renderMode = 'menu';
    Audio.stopBGM(0.5);
    UI.title({ bestTotal: Records.best(STAGES[0].id), stars: Records.stars(STAGES[0].id), starsMax: 3, continueStage: 0 });
    UI.show('title');
    this.stage = STAGES[0]; this.buildStage(this.stage);
    this.demo = true;
  },
  toSelect() {
    this.state = 'select'; Input.enabled = false; Engine.renderMode = 'menu'; this.demo = true;
    UI.cards(STAGES, Records.allBest(), Records.allStars(), STAGES.length, (n, oni) => { Audio.play('ui'); this.startStage(n, oni); });
    UI.show('select');
  },
  // その部屋の時間(おにモードは 0.6倍、0.5秒きざみ)
  areaTime(A) { const t = (A && A.time != null ? A.time : null) || this.stage.time || CONFIG.STAGE_TIME; return this.oni ? Math.max(4, Math.round(t * ONI_TIME * 2) / 2) : t; },
  recId(st) { return (st || this.stage).id + (this.oni ? '_oni' : ''); },
  async startStage(no, oni) {
    if (this._loading) return;
    this._loading = true;
    this.oni = !!oni || isOniHash();
    const st = STAGES[no - 1]; this.stage = st; this.stageNo = no; this.demo = false;
    this.state = 'loading'; Input.enabled = false; Engine.renderMode = 'menu';
    Audio.stopBGM(0.3);
    UI.loading(st.title, st.sub); UI.show('loading');
    await new Promise((r) => setTimeout(r, 30));
    const bgmP = Audio.prepareBGM(st.bgm, Engine.quality === 'low');
    this.buildStage(st);
    await bgmP;
    Score.reset(World.total);
    this._helped = false; this.areaNo = 0; this.areasDone = 0; this.moveT = 0; this.crumbleT = 0; this.cleared = false; this._helpMiss = {}; this.finale = false; this._sinkAt = null; World.endFinale(); this._passed = false; this._goNext = false; this.perfects = 0; UI.goBtn(false);
    { const ja = parseInt(hashValue('area') || '0', 10) - 1;   // 確かめ用: #area=2 で 2つ目のエリアから
      if (ja > 0 && ja < this.areas.length) { this.areaNo = ja; this.areasDone = ja; const c = Object.assign({}, st.camera, this.areas[ja].camera); Engine.basePos.fromArray(c.pos); Engine.baseLook.fromArray(c.look); for (let k = 0; k < ja; k++) { World.collapseArea(k, Engine.basePos); World.openTo(k + 1, Engine.basePos); } World.clearDyn && World.clearDyn(); const sp = this.areas[ja].spot; if (sp) this._applySpot(sp); } }
    this.timeLeft = this.areaTime(this.areas[this.areaNo]); this.timeMax = this.timeLeft; this.countT = CONFIG.COUNTDOWN; this.shots = 0; this.misses = 0; this.snapped = 0; this.collapses = 0; this.finalSlow = false;
    Engine.resetMeasure(); Engine.timeScale = 1; Engine.slowT = 0; Engine.hitStopT = 0; Engine.renderMode = 'play';
    UI.show('play'); UI.hud(0, this.timeLeft, 0, 0, 0, 0); UI.countdown('3');
    this.state = 'countdown'; this._loading = false;
  },
  beginPlay() {
    this.state = 'play'; Input.enabled = true; Input.clear(); UI.countdown(null); this._playT = 0; this._areaT0 = 0; this._scopeArea(this.areaNo);
    Audio.startBGM(CONFIG.BGM_VOL * 0.8);
    if (!Records.hintShown()) { UI.hint('どこでも タップ! なぞると 連射', 2.8); Records.setHintShown(); }
    if (this.oni) UI.big('👹 おにモード', 'ぜんぶ こわさないと すすめない!', 2.0);
  },
  pause() {
    if (this.state !== 'play' && this.state !== 'countdown') return;
    this.state = 'pause'; Input.enabled = false; Engine.renderMode = 'pause'; UI.show('pause'); UI.countdown(null);
    if (Audio.ctx) Audio.ctx.suspend().catch(() => {});
  },
  resume() {
    if (this.state !== 'pause') return;
    this._unlock(); UI.show('play'); Engine.renderMode = 'play'; this.state = 'countdown'; this.countT = 1.5;
  },
  // 照明・ネオンの まわりに 光の にじみ(近くの 光る かたまりを まとめて 1つ)。こわれた割合で うすくなって 消える
  _makeHalos() {
    const cl = {}, L = [];
    for (let i = 0; i < World.N; i++) {
      const mt = World.mat[i]; if (mt !== 'lamp' && mt !== 'neon') continue;
      const key = World.body[i] + ':' + Math.floor(World.cx[i] / 0.7) + ':' + Math.floor(World.cy[i] / 0.7) + ':' + Math.floor(World.cz[i] / 0.7);
      const c = cl[key] || (cl[key] = { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, ids: [], neon: mt === 'neon' });
      c.x += World.cx[i]; c.y += World.cy[i]; c.z += World.cz[i]; c.r += World.col[i * 3]; c.g += World.col[i * 3 + 1]; c.b += World.col[i * 3 + 2]; c.ids.push(i);
    }
    for (const k in cl) {
      const c = cl[k], n = c.ids.length; if (L.length >= 180) break;
      const s = Math.min(2.2, 0.75 + 0.28 * Math.sqrt(n)) * (c.neon ? 0.8 : 1), a = c.neon ? 0.42 : 0.38;
      L.push({ x: c.x / n, y: c.y / n - 0.06, z: c.z / n, s, r: c.r / n, g: c.g / n, b: c.b / n, a, a0: a, ids: c.ids });
    }
    this._halos = L; this._haloT = 0;
    Fx.setHalos(L);
  },
  _updateHalos(dt) {
    const L = this._halos; if (!L || !L.length) return;
    this._haloT -= dt; if (this._haloT > 0) return; this._haloT = 0.1;
    for (let k = 0; k < L.length; k++) {
      const h = L[k]; if (!h.a) continue;
      let alive = 0; for (const i of h.ids) if (World.state[i] === 0) alive++;
      const f = alive / h.ids.length, a = f < 0.5 ? 0 : h.a0 * (0.4 + 0.6 * f);
      if (a !== h.a) { h.a = a; Fx.haloAlpha(k, a); }
    }
  },
  // ねらう物の上の ▼(黄色)。こわしたら消える
  _makeMarks() {
    if (this.marks) for (const m of this.marks) Engine.scene.remove(m.s);
    this.marks = [];
    if (!this._markTex) {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      g.fillStyle = '#ffd23a'; g.strokeStyle = '#000'; g.lineWidth = 5; g.beginPath(); g.moveTo(8, 12); g.lineTo(56, 12); g.lineTo(32, 54); g.closePath(); g.stroke(); g.fill();
      this._markTex = new THREE.CanvasTexture(c);
    }
    const box = {};
    for (let i = 0; i < World.N; i++) {
      const t = World.bodies[World.body[i]].tg; if (!t || !World.tgMark[t]) continue;
      const b = box[t] || (box[t] = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9, off: World.bodies[World.body[i]].markOff });   // off = ▼を ずらす [x, y, z](となりの▼と 重なるとき)
      b.y0 = Math.min(b.y0, World.cy[i] - World.hy[i]);
      b.x0 = Math.min(b.x0, World.cx[i]); b.x1 = Math.max(b.x1, World.cx[i]); b.z0 = Math.min(b.z0, World.cz[i]); b.z1 = Math.max(b.z1, World.cz[i]); b.y1 = Math.max(b.y1, World.cy[i] + World.hy[i]);
    }
    for (const t in box) {
      const b = box[t], sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this._markTex, depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false }));
      sp.scale.set(0.075, 0.075, 1); sp.renderOrder = 20; const o = b.off || [0, 0, 0]; sp.position.set((b.x0 + b.x1) / 2 + o[0], b.y1 + 0.35 + o[1], (b.z0 + b.z1) / 2 + o[2]);
      Engine.scene.add(sp); this.marks.push({ s: sp, t: +t, y: sp.position.y, y0: b.y0 + 0.15 + o[1], a: World.tgArea[t] });
    }
  },
  _updateMarks(dt) {
    if (!this.marks) return;
    this._mT = (this._mT || 0) + dt;
    for (const m of this.marks) {
      const done = World.tgDone(m.t);
      if (done && !m.done) { m.done = true; m.k = 1; Audio.play('star'); if (this.state === 'play' && !(this.crumbleT > 0)) { Engine.slowMo(0.35, 0.4); Fx.flash(0.25); Engine.shake(0.8); Fx.glow(m.s.position, 0xffd23a, 2.4, 0.45, { power: 0.8, grow: 1.4, toCam: 0.6 }); Fx.sparks(m.s.position, 40, 0xffd870, { speed: 5, life: 0.8, up: 0.9, gravity: 0.8, streak: 0.04 }); Engine.zoomPunch(2.2, 0.4); Sound.play('target_down', { vol: 0.9 }); const T = (this.areas[m.a] || {}).goal; UI.float(Engine.w / 2, Engine.h * 0.36, (T && T.target ? T.target : '大物') + ' げきは!', 'gold'); } }
      if (m.done) { m.k -= dt * 3; m.s.scale.setScalar(Math.max(0, 0.075 * (1 + (1 - m.k)))); m.s.material.opacity = Math.max(0, m.k); m.s.visible = m.k > 0; continue; }
      m.s.visible = m.a === this.areaNo && this.state !== 'result' && !(this.moveT > 0 && this.moveT < this.moveDur * 0.55);   // 移る前半は 出さない(割れる前の 壁の上に 浮いて見える)
      m.s.position.y = m.y + Math.sin(this._mT * 4) * 0.08;
      if (m.s.visible) this._keepMarkBelowBar(m);
    }
    this._updateHelpMarks(dt);
  },
  // ▼が 上の 時計や「どこでも タップ」の 帯に かくれないように: 高すぎるときは 物の 上に 下ろす(▼は 物の 前に 描く)
  _keepMarkBelowBar(m) {
    const cam = Engine.camera, lim = Engine.s * 212, bob = Math.sin(this._mT * 4) * 0.08;
    // 左右の はし(画面の 端 から 44px より 外)に 出たら 内側へ 寄せる(▼は 物の 上の まま。0.5m まで)
    if (m.x == null) { m.x = m.s.position.x; m.z = m.s.position.z; }
    m.s.position.x = m.x; m.s.position.z = m.z;
    { const sx = () => (_v.copy(m.s.position).project(cam).x + 1) / 2 * Engine.w, edge = 44 * Engine.s, x0 = sx();
      if (_v.z < 1 && (x0 < edge || x0 > Engine.w - edge)) {
        _v2.set(1, 0, 0).applyQuaternion(cam.quaternion); const dir = x0 < edge ? 1 : -1;
        for (let k = 1; k <= 10; k++) { m.s.position.set(m.x + _v2.x * dir * 0.05 * k, m.s.position.y, m.z + _v2.z * dir * 0.05 * k); const x = sx(); if (x >= edge && x <= Engine.w - edge) break; }
      } }
    const sy = (y) => { _v.set(m.s.position.x, y, m.s.position.z).project(cam); return (1 - _v.y) / 2 * Engine.h; };
    if (_v.set(m.s.position.x, m.s.position.y, m.s.position.z).project(cam).z > 1 || sy(m.s.position.y) >= lim) return;
    let lo = m.y0, hi = m.y;   // lo = 物の 下のほう(ここまでは 下ろしてよい)
    if (sy(lo) < lim) { m.s.position.y = lo + bob * 0.5; return; }
    for (let k = 0; k < 10; k++) { const mid = (lo + hi) / 2; if (sy(mid) >= lim) lo = mid; else hi = mid; }
    m.s.position.y = lo + bob * 0.5;
  },
  // エリアの のこりが 3個以下になったら、▼でない のこりの物にも 小さい印(水色の ●)を出す(最後の1個を 探させない)
  _updateHelpMarks(dt) {
    if (!this._help) this._help = [];
    const H = this._help, on = this.areas && this.state === 'play' && !(this.moveT > 0) && !(this.crumbleT > 0) && (this._passed ? World.targetsLeft(this.areaNo, true) > 0 && World.targetsLeft(this.areaNo, true) <= 5 : this.areaLeftItems(this.areaNo) > 0 && this.areaLeftItems(this.areaNo) <= 3);   // 合格したあとは のこり5個から 印(パーフェクトを ねらいやすく)
    if (!on) { for (const h of H) h.visible = false; this._helpT = 0; return; }
    this._helpT = (this._helpT || 0) - dt;
    if (this._helpT <= 0) {
      this._helpT = 0.4;
      if (!this._helpTex) {
        const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
        g.fillStyle = '#3ef0ff'; g.strokeStyle = '#000'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 20, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 8, 0, Math.PI * 2); g.fill();
        this._helpTex = new THREE.CanvasTexture(c);
      }
      const a = this.areaNo, acc = {};
      for (const t in World.tgTot) if (World.tgArea[t] === a && World.tgTot[t] >= 4 && !World.tgSkip[t] && !World.tgDone(t)) acc[t] = { x: 0, z: 0, n: 0, y1: -1e9, mk: World.tgMark[t] };   // ▼の物も とどくか 調べる(印は ▼でない物だけ)
      for (let i = 0; i < World.N; i++) {
        if (World.state[i] !== 0) continue;
        const t = World.bodies[World.body[i]].tg, q = t && acc[t]; if (!q) continue;
        q.x += World.cx[i]; q.z += World.cz[i]; q.n++; q.y1 = Math.max(q.y1, World.cy[i] + World.hy[i]);
      }
      // のこりの物に 弾が とどくか 確かめる(がれきの うしろに かくれた・画面の外 → 数えない)
      const cam = Engine.camera, d = new THREE.Vector3(), v = new THREE.Vector3(), out = { i: -1, t: 0, point: new THREE.Vector3(), normal: new THREE.Vector3() }, ids = {};
      for (let i = 0; i < World.N; i++) { if (World.state[i] !== 0) continue; const t = World.bodies[World.body[i]].tg; if (t && acc[t]) (ids[t] || (ids[t] = [])).push(i); }
      for (const t in acc) {
        const L = ids[t]; let ok = false;
        if (L) for (let k = 0; k < 10 && !ok; k++) {
          const i = L[(Math.random() * L.length) | 0];
          v.set(World.cx[i], World.cy[i], World.cz[i]).project(cam); if (!(Math.abs(v.x) < 0.92 && v.y > -0.9 && v.y < 0.8 && v.z < 1)) continue;
          d.set(World.cx[i], World.cy[i], World.cz[i]).sub(cam.position).normalize();
          const h = World.raycast(cam.position, d, out); if (h && World.bodies[World.body[h.i]].tg === +t) ok = true;
        }
        if (!ok) { this._helpMiss = this._helpMiss || {}; this._helpMiss[t] = (this._helpMiss[t] || 0) + 1; if (this._helpMiss[t] >= (acc[t].mk ? 6 : 3)) { World.tgSkip[t] = true; acc[t].n = 0; } }
        else if (this._helpMiss) this._helpMiss[t] = 0;
      }
      let k = 0;
      for (const t in acc) {
        const q = acc[t]; if (!q.n || q.mk) continue;
        let sp = H[k];
        if (!sp) { sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this._helpTex, depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false })); sp.renderOrder = 21; Engine.scene.add(sp); H.push(sp); }
        sp.userData.y = q.y1 + 0.25; sp.position.set(q.x / q.n, sp.userData.y, q.z / q.n); sp.visible = true; k++;
      }
      for (; k < H.length; k++) H[k].visible = false;
    }
    const s = 0.05 * (1 + 0.25 * Math.sin(this._mT * 7));
    for (const h of H) if (h.visible) { h.scale.set(s, s, 1); h.position.y = h.userData.y + Math.sin(this._mT * 4) * 0.05; }
  },

  // エリアに入ったとき: 画面に 見えない物は 数えない(縦長の画面で 左右に はみ出す物)
  _scopeArea(a) {
    // 画面の中に 見えていて、しかも 弾が とどく(手前の物に かくれていない)物だけ 数える。▼の物は いつも数える
    const cam = Engine.camera.clone(); cam.position.copy(Engine.basePos); cam.lookAt(Engine.baseLook); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const v = new THREE.Vector3(), d = new THREE.Vector3(), out = { i: -1, t: 0, point: new THREE.Vector3(), normal: new THREE.Vector3() };
    const pick = {};   // 物ごとに かたまりを いくつか えらぶ(画面の中の物だけ)
    for (let i = 0; i < World.N; i++) {
      if (World.state[i] !== 0) continue;
      const t = World.bodies[World.body[i]].tg; if (!t || World.tgArea[t] !== a || World.tgMark[t]) continue;
      v.set(World.cx[i], World.cy[i], World.cz[i]).project(cam);
      if (!(Math.abs(v.x) < 0.9 && v.y > -0.88 && v.y < 0.78 && v.z < 1)) continue;
      const L = pick[t] || (pick[t] = []); L.push(i);
    }
    for (const t in World.tgTot) {
      if (World.tgArea[t] !== a || World.tgMark[t]) continue;
      const L = pick[t]; let ok = false;
      if (L) for (let k = 0; k < 14 && !ok; k++) {
        const i = L[(k * 7919 + (k ? (Math.random() * L.length) | 0 : 0)) % L.length];
        d.set(World.cx[i], World.cy[i], World.cz[i]).sub(cam.position).normalize();
        const h = World.raycast(cam.position, d, out);
        if (h && World.bodies[World.body[h.i]].tg === +t) ok = true;
      }
      World.tgSkip[t] = !ok;
    }
  },
  _autoTarget() {   // 確かめ用の 自動の撃ち手: のこりの物(印のある物)の 見えている所を ねらう
    const a = this.areaNo, L = [];
    for (let i = 0; i < World.N; i++) { if (World.state[i] !== 0) continue; const t = World.bodies[World.body[i]].tg; if (t && World.tgArea[t] === a && !World.tgDone(t)) L.push(i); }
    for (let k = 0; k < 12 && L.length; k++) {
      const i = L[(Math.random() * L.length) | 0], t = World.bodies[World.body[i]].tg;
      const v = new THREE.Vector3(World.cx[i], World.cy[i], World.cz[i]).project(Engine.camera);
      if (!(Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && v.z < 1)) continue;
      _rd.set(World.cx[i], World.cy[i], World.cz[i]).sub(Engine.camera.position).normalize();
      const h = World.raycast(Engine.camera.position, _rd, hit); if (!h || World.bodies[World.body[h.i]].tg !== t) continue;
      return [(v.x + 1) / 2 * Engine.w, (1 - v.y) / 2 * Engine.h];
    }
    return null;
  },

  // ---------- エリア ----------
  // エリアの目標 = 見えている物の CLEAR_ITEMS 割を こわす(面で goal.items を それより低く書いたら そちら)。▼の物は ぜんぶ
  areaNeed(a) { const A = this.areas[a] || {}, all = World.targetsAll(a, true); return Math.max(1, Math.ceil(all * (this.oni ? 1 : Math.min(CLEAR_ITEMS, (A.goal && A.goal.items) || 1)) - 1e-6)); },
  areaLeftItems(a) { const all = World.targetsAll(a, true), left = World.targetsLeft(a, true); return Math.max(0, this.areaNeed(a) - (all - left)); },
  areaProgress() { if (this.moveT > 0) return 0; if (this.crumbleT > 0) return 1; const a = this.areaNo, need = this.areaNeed(a); return Math.min(World.targetsLeft(a) > 0 ? 0.95 : 1, (need - this.areaLeftItems(a)) / need); },   // ▼が のこっている間は 95% で止める(100% なのに 合格しない、を なくす)
  goalText() {
    const A = this.areas[this.areaNo] || {}, tL = World.targetsLeft(this.areaNo), n = this.areas.length;
    const head = (this.oni ? '👹' : '') + (n > 1 ? 'エリア' + (this.areaNo + 1) + '/' + n + ' ' : '');
    if (this.moveT > 0) return head + 'へやを いどう中…';
    if (this.crumbleT > 0) return head + (this.finale || this.cleared ? 'ぜんぶ こわした!' : 'つぎへ!');
    const g = A.goal || {}, li = this.areaLeftItems(this.areaNo);
    if (this._passed) { const al = World.targetsLeft(this.areaNo, true); return head + '合格! ' + (al > 0 ? 'のこり' + al + '個 こわせる' : ''); }
    return head + 'のこり' + li + '個' + (tL > 0 ? ' ▼あと' + tL : '');
  },
  _checkArea() {
    if (this.cleared || !this.areas) return;
    const a = this.areaNo;
    if (this.crumbleT > 0) return;
    if (this.areaLeftItems(a) > 0 || World.targetsLeft(a) > 0) return;
    // 8割(と ▼ぜんぶ)で 合格。そのまま 時間いっぱい こわし続けられる。▶ボタン・ぜんぶ こわす・時間切れ で 次へ
    const perfect = World.targetsLeft(a, true) === 0;
    if (!this._passed) {
      this._passed = true;
      if (!perfect) {
        Audio.play('star'); Fx.flash(0.15);
        UI.big('合格!', 'もっと こわせる!', 1.1);
        if (!this.auto || !/(^|[#&])full(&|$)/.test(location.hash)) UI.goBtn(true);
        if (this.auto && !/(^|[#&])full(&|$)/.test(location.hash)) this._goNext = true;
        if (!this._goNext) return;
      }
    }
    if (!perfect && !this._goNext) return;
    this._goNext = false; UI.goBtn(false); this._passed = false;
    if (perfect) { this.perfects = (this.perfects || 0) + 1; Score.score += 2000; }
    // ほぼ ぜんぶ こわした → のこりが まるごと くずれ落ちる(見せ場)→ 壁が はじけて 次へ
    const last = a + 1 >= this.areas.length;
    Input.enabled = false; Input.clear();
    // ▼と ガラスの ひびの模様は すぐ消す
    if (this.marks) for (const m of this.marks) if (m.a === a) { m.done = true; m.k = 0; m.s.visible = false; }
    Fx.glassCrackClear(() => true);
    if (!last) {
      this.crumbleT = 1.5; this._sinkAt = 0.5;
      World.collapseArea(a, Engine.basePos); Engine.shake(1.5); Fx.flash(0.45); Engine.slowMo(0.6, 0.45, true); this._crumbleDust(a); Sound.play('room_collapse', { vol: 1 }); Sound.play('crumble', { vol: 0.7 });
      { this._bigAt = performance.now(); const rc = this._roomCenter(); this._bigFx(rc, 0.6); this._lightPop(rc, 0xffe2b8, 26, 0.22); } Sound.play('clear_sting', { vol: 0.9 }); Audio.setSlow(true); this._unslowT = 0.6;
      UI.big(perfect ? 'パーフェクト!' : 'エリア クリア!', perfect ? '+2000点' : '', 1.4);
      return;
    }
    // ★ 最後のエリア: かべ・天井・柱も いっしょに ぜんぶ 崩れ落ちる → がれきが 床に沈んで ほこりと 消える → 何もなくなる
    this.finale = true; this.crumbleT = 2.6; this._sinkAt = 1.25;
    const cam = Engine.camera, pv = new THREE.Vector3();
    World.collapseArea(a, Engine.basePos, true, (x, y, z) => { if (Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) < 3) return 1; pv.set(x, y, z).project(cam); return Math.abs(pv.x) < 1.15 && Math.abs(pv.y) < 1.15 && pv.z < 1 ? 1 : 0; });   // カメラの すぐ近くの物も 見えている物として 崩す
    Engine.shake(2.2); Fx.flash(0.6); Engine.slowMo(0.55, 0.5, true); Engine.hitStop(0.08); this._rumbleT = 2.4;
    { this._bigAt = performance.now(); const rc = this._roomCenter(); this._bigFx(rc, 1); this._lightPop(rc, 0xffe6c0, 32, 0.3); } Audio.setSlow(true); this._unslowT = 0.7;
    setTimeout(() => { if (this.finale) { const c = this._roomCenter(4.5); Fx.wave(c, 9, 0xffc890, 0.9, 0.5); Fx.glow(_v.set(c.x, 2, c.z), 0xfff0d8, 6, 0.5, { power: 0.4, grow: 1, toCam: 2 }); } }, 450);
    for (let k = 0; k <= a; k++) this._crumbleDust(k, k === a ? 14 : 4);
    Sound.play('room_collapse', { vol: 1 }); Sound.play('crumble', { vol: 0.9 }); Sound.play('pillar_crack', { vol: 0.8 });
    setTimeout(() => Sound.play('ceiling_fall', { vol: 0.9 }), 250);
    setTimeout(() => Sound.play('heavy_land', { vol: 0.9 }), 650);
    setTimeout(() => Sound.play('rubble_trickle', { vol: 0.6 }), 1300);
    UI.big(perfect ? 'パーフェクト!' : 'ぜんぶ こわした!', perfect ? '+2000点' : '', 1.6);
  },
  _roomCenter(d) {
    const f = _v2.subVectors(Engine.baseLook, Engine.basePos).setY(0).normalize();
    return new THREE.Vector3(Engine.basePos.x + f.x * (d || 3.5), 0, Engine.basePos.z + f.z * (d || 3.5));
  },
  // 部屋が くずれるとき: エリアの あちこちから 大きな ほこりと 火花
  _crumbleDust(a, n) {
    const P = [];
    for (let k = 0; k < 600 && P.length < (n || 9); k++) { const i = (Math.random() * World.N) | 0; if (World.areaOf[i] === a && World.cnt[i]) P.push(i); }
    for (const i of P) {
      _v.set(World.cx[i], World.cy[i], World.cz[i]);
      Dust.puff(_v, 10, { color: (MAT[World.mat[i]] || MAT.plaster).dust, size: 0.9, alpha: 0.55, life: 3.0, spread: 0.8, speed: 1.4, up: 0.6 });
      Fx.sparks(_v, 10, 0xffd8a0, { speed: 5, life: 0.5 });
    }
  },
  // がれきが 沈みはじめたとき: 床の あちこちから 低い ほこり
  _sinkDust() {
    const cam = Engine.camera, f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize();
    for (let k = 0; k < 10; k++) {
      const d = 2 + Math.random() * 7, sx = (Math.random() - 0.5) * d * 0.9;
      _v.set(cam.position.x + f.x * d - f.z * sx, 0.15, cam.position.z + f.z * d + f.x * sx);
      Dust.puff(_v, 8, { color: 0xc8c2b6, size: 1.0, alpha: 0.5, life: 3.2, spread: 1.2, speed: 1.2, up: 0.25 });
    }
  },
  _afterCrumble() {
    const a = this.areaNo;
    this.areasDone = a + 1;
    const last = a + 1 >= this.areas.length;
    if (this.auto) { console.log('RESULT AREA', a + 1, 'のこり', this.timeLeft.toFixed(1), '秒', 'つかった', (this._playT - (this._areaT0 || 0)).toFixed(1), this._one ? 'さいごの1個 ' + (this._playT - this._one.t).toFixed(1) + '秒 ' + JSON.stringify(this._one.r.items.map(o => [o.name, o.mark, o.tot, o.need, o.hp, o.vis, o.reach])) : ''); this._one = null; } this._usedT = this._playT - (this._areaT0 || 0); this._areaT0 = this._playT;
    const bonus = Math.round(this.timeLeft) * 100;
    Score.score += bonus;
    if (last) {
      this.cleared = true;
      Score.score += Math.round(this.timeLeft) * 400;
      UI.big('クリア!', '+' + (Math.round(this.timeLeft) * 500) + '点', 1.8);
      Audio.play('perfect');
      for (let k = 0; k < 4; k++) { _v.set(Engine.basePos.x, 1.4 + Math.random(), Engine.basePos.z).addScaledVector(_v2.subVectors(Engine.baseLook, Engine.basePos).setY(0).normalize(), 3 + Math.random() * 3); _v.x += (Math.random() - 0.5) * 2; Fx.sparks(_v, 40, k % 2 ? 0xffd166 : 0xffffff, { speed: 3, gravity: 0.5, up: 1.2, life: 1.2, streak: 0.04 }); }
      this._clearBursts();
      this.finish(true); return;
    }
    const N = this.areas[a + 1];
    const add = N.time != null ? this.areaTime(N) : 20;
    // 持ちこしは 8秒まで(のこりが 多すぎて 時計が 1分を こえると ギリギリ感が なくなる)。こえた分は 点に
    const CARRY = this.oni ? ONI_CARRY : CARRY_NORMAL, over = Math.max(0, this.timeLeft - CARRY);
    if (over > 0) { this.timeLeft = CARRY; Score.score += Math.round(over) * 200; }
    if (!this.oni) this.timeLeft = Math.max(this.timeLeft, 4);   // ふつうモード: ぎりぎりで ぬけても 次の部屋は 4秒の ゆとりから
    this._helped = false;
    this.timeLeft += add; this.timeMax = this.timeLeft;
    // はやく こわせたら スピードボーナス(急ぐ 得を 見せる)
    const qk = this._usedT != null && this._usedT <= this.areaTime(this.areas[a]) * 0.45, qb = qk ? 1500 : 0;
    if (qb) Score.score += qb;
    const sub = [qk ? '⚡はやい! +' + qb : '', over >= 1 ? 'あまった時間 +' + (Math.round(over) * 200) + '点' : '+' + add + '秒'].filter(Boolean).join('\n');
    UI.big('つぎの へやへ!', sub, 1.2); Audio.play('star');
    Score.combo = 0; Score.comboT = 0;   // コンボは 部屋ごとに 切る
    // 間の壁が はじけ飛んで、カメラが 次へ動く
    this.areaNo = a + 1; this.moveT = 0.0001; this.moveDur = N.moveTime || 1.6;
    this._camFrom = { p: Engine.basePos.clone(), l: Engine.baseLook.clone() };
    const c = Object.assign({}, this.stage.camera, N.camera);
    this._camTo = { p: new Engine.basePos.constructor().fromArray(c.pos), l: new Engine.baseLook.constructor().fromArray(c.look) };
    { const f = this._camFrom, t = this._camTo, y0 = Math.atan2(f.l.x - f.p.x, f.l.z - f.p.z), y1 = Math.atan2(t.l.x - t.p.x, t.l.z - t.p.z); let d = Math.abs(y1 - y0) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; this._turnBig = d > 2.2; }
    this._midClear = false;
    Input.enabled = false; Input.clear();
    setTimeout(() => { if (World.openTo(this.areaNo, this._camFrom.p)) { Engine.shake(1.0); Fx.flash(0.3); Sound.play('wall_burst', { vol: 1 }); Fx.glow(_v.copy(this._camTo.p).lerp(this._camFrom.p, 0.5).setY(1.4), 0xffe0b8, 3, 0.35, { power: 0.5, grow: 1, toCam: 1 }); } }, 350);
    if (N.spot) { const s = N.spot; this._spotTo = s; }
  },
  // エリアの明かり: 影の出る明かり(spot)と、points(2つまで。部屋の雰囲気の明かりを そのエリアへ 移す)
  _applySpot(s) {
    this.spot.position.fromArray(s.pos); this.spot.target.position.fromArray(s.target); if (s.power) this.spotBase = s.power;
    if (s.points) s.points.forEach((d, k) => { const p = Engine.points[k + 1]; if (!p || !d) return; p.position.fromArray(d.pos); p.color.set(d.color || '#ffffff'); p.intensity = d.power || 1; p.distance = d.distance || 10; p.userData.base = p.intensity; });
  },
  _moveStep(dt) {
    this.moveT += dt;
    const k = Math.min(1, this.moveT / this.moveDur), ez = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    let e = ez(k), er = e;
    if (this._turnBig) { er = ez(Math.min(1, k / 0.38)); e = ez(Math.max(0, (k - 0.25) / 0.75)); }   // ふり返り: 先に その場で 向きを変えて(柱の 横で 画面が ふさがらない)、それから 進む
    Engine.basePos.lerpVectors(this._camFrom.p, this._camTo.p, e);
    if (k >= 0.5 && !this._midClear && World.clearWall) { this._midClear = true; World.clearWall(this.areaNo, this._camTo.p, 3.0); }   // 着く前に 手前の かけらを 消す
    // 向きは 角度で まわす(見る点を まっすぐ 動かすと ふり返るとき 上や 下を 向いて 何もない所が 見える)
    const ang = (p, l) => { const dx = l.x - p.x, dy = l.y - p.y, dz = l.z - p.z, h = Math.hypot(dx, dz); return [Math.atan2(dx, dz), Math.atan2(dy, h), Math.hypot(h, dy)]; };
    const A0 = ang(this._camFrom.p, this._camFrom.l), A1 = ang(this._camTo.p, this._camTo.l);
    let dy = A1[0] - A0[0]; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    const yaw = A0[0] + dy * er, pit = A0[1] + (A1[1] - A0[1]) * er, L = A0[2] + (A1[2] - A0[2]) * er;
    Engine.baseLook.set(Engine.basePos.x + Math.sin(yaw) * Math.cos(pit) * L, Engine.basePos.y + Math.sin(pit) * L, Engine.basePos.z + Math.cos(yaw) * Math.cos(pit) * L);
    if (k >= 1) Engine.baseLook.copy(this._camTo.l);
    if (k >= 1) {
      this.moveT = 0; Input.enabled = true; Input.clear(); this._scopeArea(this.areaNo);
      if (World.clearWall) { const a = this.areaNo, c = Engine.basePos.clone(); World.clearWall(a, c, 3.0); setTimeout(() => { if (this.areaNo === a) World.clearWall(a, c, 3.0); }, 1200); }   // 飛ばした壁の かけらが 手前に 残らないように
      if (this._spotTo) { this._applySpot(this._spotTo); this._spotTo = null; }
      const A = this.areas[this.areaNo]; if (A.hint) UI.hint(A.hint, 2.4);
    }
  },
  finish(clear) {
    UI.goBtn(false);
    this.state = 'finish'; Input.enabled = false; this.finishT = CONFIG.FINISH_LINGER + (this.finale ? 2.0 : 0.6);   // 最後は 何もなくなるまで 見せる
    Audio.stopBGM(0.6);
    if (!clear) { Audio.play('finish'); UI.big('タイムアップ!', this.areas && this.areas.length > 1 ? 'エリア ' + this.areasDone + '/' + this.areas.length : '', 1.6); }
  },
  showResult() {
    this.state = 'result'; Engine.renderMode = 'menu';
    const ratio = World.ratio(), st = this.stage, n = this.areas.length;
    // ★: 1 = 最初のエリア、2 = 全部クリア、3 = 全部クリアで ほぼ全部の部屋を パーフェクト(5部屋なら 4部屋)。おにモードは クリアで ★3つ
    const pf = this.perfects || 0, stars = n > 1 ? (this.cleared ? (this.oni || pf >= Math.max(1, n - 1) ? 3 : 2) : this.areasDone >= 1 ? 1 : 0) : Score.stars(ratio);
    const rid = this.recId(st), hadOni = Records.stars(st.id) >= 3;
    const { newBest } = Records.save(rid, Score.score, stars);
    // クリアタイム(はやいほど よい)
    let tLabel = null;
    if (n > 1 && this.cleared) { const t = Math.round(this._playT * 10) / 10, bt = Records.bestTime(rid), nb = !bt || t < bt; if (nb) Records.saveTime(rid, t); tLabel = 'クリアタイム ' + t.toFixed(1) + '秒' + (nb ? (bt ? '  ⏱ 新記録!' : '') : '  (ベスト ' + bt.toFixed(1) + '秒)'); }
    Audio.play('result');
    const oniOpen = !this.oni && n > 1 && stars >= 3;
    UI.result({ title: (this.oni ? '👹 ' : '') + st.title, ratio, score: Score.score, best: Records.best(rid), newBest, stars, maxCombo: Score.maxCombo, chain: this.collapses,
      head: n > 1 ? (this.cleared ? 'クリア!' : 'エリア ' + this.areasDone + '/' + n) : '', label: n > 1 ? (this.cleared ? tLabel : 'まで すすんだ') : null, clear: this.cleared,
      perfect: false, perfectBonus: 0, isLast: this.stageNo >= STAGES.length, king: false, onStar: () => Audio.play('star'),
      oni: oniOpen, oniNew: oniOpen && !hadOni, hintStar: !this.oni && n > 1 && this.cleared && stars < 3 ? '★3つ = ' + Math.max(1, n - 1) + '部屋 パーフェクト(いま ' + pf + ')' : '' });
    const sub = document.getElementById('resSub'); if (sub) sub.innerHTML = [n > 1 ? Math.round(ratio * 100) + '% こわした' : '', 'さいだい ' + Score.maxCombo + 'コンボ', '大くずれ ' + this.collapses + '回'].filter(Boolean).map(t => '<span class="nw">' + t + '</span>').join(' ・ ');
    if (this.auto) console.log('RESULT', JSON.stringify(this._statsLine()));
  },
  // 確かめ用: エリアの のこりの物(名前・場所・かたさ・画面に うつるか・弾が とどくか)
  _leftReport() {
    const a = this.areaNo, out = [], cam = Engine.camera, v = new THREE.Vector3(), d = new THREE.Vector3(), o = { i: -1, t: 0, point: new THREE.Vector3(), normal: new THREE.Vector3() };
    for (const t in World.tgTot) {
      if (World.tgArea[t] !== a || World.tgTot[t] < 4 || World.tgSkip[t] || World.tgDone(t)) continue;
      const L = []; let hp = 0, nm = '';
      for (let i = 0; i < World.N; i++) { const b = World.bodies[World.body[i]]; if (b.tg !== +t) continue; if (!nm) nm = b.name; if (World.state[i] === 0 && World.cnt[i]) { L.push(i); hp += World.hp[i]; } }
      let vis = 0, reach = 0, x = 0, y = 0, z = 0;
      for (const i of L) { x += World.cx[i]; y += World.cy[i]; z += World.cz[i]; v.set(World.cx[i], World.cy[i], World.cz[i]).project(cam); if (Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 && v.z < 1) { vis++; d.set(World.cx[i], World.cy[i], World.cz[i]).sub(cam.position).normalize(); const h = World.raycast(cam.position, d, o); if (h && World.bodies[World.body[h.i]].tg === +t) reach++; } }
      const n = L.length || 1, need = World.tgNeed(t);
      out.push({ name: nm, mark: !!World.tgMark[t], tot: World.tgTot[t], gone: World.tgGone[t], need: +need.toFixed(1), live: L.length, hp: +(hp / n).toFixed(1), pos: [+(x / n).toFixed(1), +(y / n).toFixed(1), +(z / n).toFixed(1)], vis, reach });
    }
    return { area: a, need: this.areaNeed(a), left: this.areaLeftItems(a), all: World.targetsAll(a, true), items: out };
  },
  _statsLine() {
    const r = Engine.renderer.info.render;
    return { ratio: +World.ratio().toFixed(3), score: Score.score, shots: this.shots, misses: this.misses, missRate: this.shots ? +(this.misses / this.shots).toFixed(3) : 0, snapped: this.snapped, collapses: this.collapses, area: this.areaNo, areasDone: this.areasDone, cleared: this.cleared, areaRatio: this.areas ? +World.areaRatio(this.areaNo).toFixed(3) : 0, tLeft: this.areas ? World.targetsLeft(this.areaNo) : 0, itemsLeft: this.areas ? this.areaLeftItems(this.areaNo) : 0,
      chunks: World.N, destroyed: World.destroyed, total: World.total, dyn: World.dynCount(), frags: World.liveFrags(), drawCalls: r.calls, tris: r.triangles, fps: Math.round(Engine.fps), ms: +this._frameMs.toFixed(2), quality: Engine.quality };
  },

  // コンボの 熱: 10・25・50・100 で 段が 上がる(色と 強さ)。段が 上がった 瞬間に 音と 文字の ぽん
  _updateHeat(dt) {
    const play = this.state === 'play' && !(this.moveT > 0);
    const c = play ? Score.combo : 0, tier = c >= 100 ? 4 : c >= 50 ? 3 : c >= 25 ? 2 : c >= 10 ? 1 : 0;
    if (tier > this._heatTier && play) {
      const el = document.getElementById('combo'); if (el && el.animate) el.animate([{ transform: 'scale(1.6)', color: '#fff' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.2,1.6,.4,1)' });
      this._heatPulse = 1;
    }
    this._heatTier = tier;
    const want = [0, 0.3, 0.42, 0.52, 0.6][tier] * (Engine.shakeWeak ? 0.5 : 1);
    this._heatK += (want - this._heatK) * Math.min(1, dt * (want > this._heatK ? 6 : 2.5));
    this._heatPulse = Math.max(0, (this._heatPulse || 0) - dt * 2.5);
    const danger = play && this.areas && !this._passed && !(this.crumbleT > 0) && this.timeLeft < 5 && this.timeLeft > 0;
    const col = danger ? '#ff1e1e' : ['#ff7a1a', '#ff7a1a', '#ff5a2a', '#ff3a6a', '#ffc23a'][tier];
    if (col !== this._heatCol) { this._heatCol = col; this._heat.style.setProperty('--hc', col); }
    let o = Math.min(0.8, this._heatK * (1 + 0.15 * Math.sin(performance.now() / 160)) + this._heatPulse * 0.3);
    if (danger) { const ph = this.timeLeft % 1; o = Math.max(o, (Engine.shakeWeak ? 0.25 : 0.45) * Math.pow(ph, 3)); }   // 1秒ごとに どくん(時計の 音と そろう)
    if (Math.abs(o - (this._heatO || 0)) > 0.01) { this._heatO = o; this._heat.style.opacity = o.toFixed(3); }
  },
  // ---------- 着弾の 光と火花(素材ごと) ----------
  _hitFx(p, n, top, rn, res) {
    const F = HITFX[top] || HITFX._, big = Math.min(1, rn / 12);
    Fx.sparks(p, Math.round(F.n * (0.8 + big * 0.6)), F.c, { speed: F.sp, normal: n, life: F.life, gravity: F.gr || 1, streak: F.st, tw: F.tw, size: F.tw ? 0.035 : 0.045 });
    Fx.glow(p, F.g, F.gs * (1.3 + big * 0.8), 0.16, { power: 0.9 });   // ふんわり 大きい光
    Fx.glow(p, 0xffffff, 0.32 + big * 0.2, 0.075, { power: 1.4, grow: 0.2 });   // まん中の 白い芯
    if (F.el || res.lamp || res.byMat.screen) {   // 照明・画面: 電気の はじける光
      const c = res.lamp ? 0xfff2d6 : F.g;
      Fx.glow(p, c, res.lamp ? 2.6 : 1.6, res.lamp ? 0.32 : 0.22, { power: 1.0, grow: 0.8, toCam: 0.4 });
      Fx.sparks(p, 14, 0xffffff, { speed: 7, normal: n, life: 0.3, gravity: 0.6, streak: 0.06, size: 0.035 });
      if (res.lamp) Fx.flash(0.08);
    }
    if (res.n >= 10) Fx.glow(p, 0xffe2b8, 1.4 + big, 0.2, { power: 0.6, grow: 1.0, toCam: 0.4 });   // 大きく こわした
  },
  _clearBursts() {
    const f = new THREE.Vector3().subVectors(Engine.baseLook, Engine.basePos).setY(0).normalize(), side = new THREE.Vector3(-f.z, 0, f.x);
    const sets = [[0xffd166, 0xff4d6d], [0x3ad8ff, 0xffffff], [0xff8ae0, 0xffd166], [0x7dff6a, 0x3ad8ff], [0xffd166, 0xff9f43]];
    { const c0 = new THREE.Vector3().copy(Engine.basePos).addScaledVector(f, 3.2); c0.y = 2.6; Fx.confetti(c0, 170, 1.2); }   // 紙ふぶき(まず ばっと)
    sets.forEach((pair, k) => setTimeout(() => {
      if (this.state !== 'finish' && this.state !== 'result') return;
      const p = new THREE.Vector3().copy(Engine.basePos).addScaledVector(f, 4.5 + Math.random() * 2).addScaledVector(side, (k % 2 ? 1 : -1) * (0.6 + Math.random() * 1.4)); p.y = 2.2 + Math.random() * 1.2;
      Fx.burst(p, pair[0], 32, { speed: 3.8, life: 1.3, gold: pair[0] === 0xffd166, white: 0 });   // 2色を まぜて ひらく
      Fx.burst(p, pair[1], 18, { speed: 2.6, life: 1.5, gold: true, white: 0 });
      Fx.sparks(p, 24, pair[0], { speed: 4.5, life: 0.7, up: 0.6, gravity: 0.5, streak: 0.05, size: 0.05 });
      Fx.glow(p, pair[0], 1.6, 0.3, { power: 0.5, grow: 1, toCam: 0 });
      Fx.confetti(p, 26, 0.8);
      Sound.play('clear_burst', { vol: 0.7, minGap: 0.05 });
    }, 120 + k * 260));
  },
  // 部屋の明かりが 一瞬 はじける(銃口用の 明かりを 借りる)
  _lightPop(c, color, power, sec) {
    const L = Engine.points[0]; L.position.set(c.x, Math.max(1.2, c.y || 0), c.z); L.color.set(color); L.intensity = power; L.distance = 9; this._flashT = this._flashMax = sec; this._flashI = power;
  },
  // 大きな崩れ・部屋クリアの 見せ場: 光・床を走る 輪・ほこりの 輪・寄る
  _bigFx(c, k) {
    _v.set(c.x, 1.2, c.z);
    Fx.glow(_v, 0xffe0b0, 2.5 + 2 * k, 0.4 + 0.2 * k, { power: 0.55, grow: 1.2, toCam: 1.2 });
    Fx.wave(c, 3 + 4 * k, 0xffd9a0, 0.55 + 0.25 * k, 0.7);
    for (let j = 0; j < 10; j++) {   // ほこりが 輪になって 床を 広がる
      const a = j / 10 * Math.PI * 2; _v2.set(Math.cos(a), 0, Math.sin(a));
      _v.set(c.x + _v2.x * 0.6, 0.15, c.z + _v2.z * 0.6);
      Dust.puff(_v, 2, { color: 0xcfc8bb, size: 0.9, alpha: 0.4, life: 2.2, spread: 0.3, speed: 2.4 + k * 1.5, dir: _v2, up: 0.15 });
    }
    Engine.zoomPunch(3 + 3 * k, 0.6 + 0.3 * k);
  },

  // ---------- 撃つ ----------
  shoot(sx, sy) {
    const play = this.state === 'play';
    if (!play && !this.demo) return;
    const cam = Engine.camera;
    _ndc.set(sx / Engine.w * 2 - 1, -(sy / Engine.h) * 2 + 1);
    ray.setFromCamera(_ndc, cam);
    _ro.copy(ray.ray.origin); _rd.copy(ray.ray.direction);
    let h = World.raycast(_ro, _rd, hit), snapped = false;
    if (!h) { h = World.nearest(_ro, _rd, 1.4, hit) || World.nearest(_ro, _rd, 4.0, hit); snapped = !!h; }
    if (play) { this.shots++; if (snapped) this.snapped++; }
    const pan = (sx / Engine.w - 0.5) * 1.2;
    if (play) {
      Sound.play('shot', { vol: 0.55, pan: pan * 0.3, minGap: 0.02 });
      Engine.shake(0.16); Engine.kick((sx / Engine.w - 0.5) * 2, (sy / Engine.h - 0.5) * 2);
      this._aim.style.transition = 'none'; this._aim.style.opacity = 1; this._aim.style.transform = `translate(${sx}px,${sy}px) scale(1.25)`;
      void this._aim.offsetWidth; this._aim.style.transition = 'opacity .35s, transform .12s'; this._aim.style.transform = `translate(${sx}px,${sy}px) scale(1)`; this._aim.style.opacity = 0;
      { const m = this._muz, mx = Engine.w * (0.5 + (sx / Engine.w - 0.5) * 0.35); m.style.transition = 'none'; m.style.opacity = 0.85; m.style.transform = `translateX(${mx}px) scale(${0.9 + Math.random() * 0.3})`; void m.offsetWidth; m.style.transition = 'opacity .09s ease-out'; m.style.opacity = 0; }
    }
    if (!h) { if (play) this.misses++; return; }
    // 弾の筋: 画面の下(少し手前)から
    _v.set(((sx / Engine.w) - 0.5) * 0.25, -0.42, -0.3).applyQuaternion(cam.quaternion).add(cam.position);
    Fx.tracer(_v, h.point);
    if (play) Fx.ring(h.point, false);
    const res = World.blast(h.point, h.normal, this.stage.blast || 0.5, { hit: h.i });
    if (!res.n && !res.chip) { if (play) this.misses++; return; }
    // いちばん多い材質で 音・火花・ほこり
    let top = 'plaster', tn = 0; for (const m in res.byMat) if (res.byMat[m] > tn) { tn = res.byMat[m]; top = m; }
    if ((res.glass || res.crackGlass) && World.bodies[World.body[h.i]].shatter) top = 'glass';   // 車の窓など 色つきの ガラス(材料は塗装)も ガラスとして 光る・鳴る
    const M = MAT[top] || MAT.plaster, dist = h.t;
    const rn = res.n + res.chip * 0.5;
    const glassy = top === 'glass' || top === 'bottle', metalish = top === 'metal' || top === 'chrome' || top === 'gold' || top === 'paint';
    Dust.puff(h.point, Math.min(18, (metalish ? 2 : 5) + rn), { color: M.dust, size: 0.45 + Math.min(0.55, rn * 0.045), alpha: glassy ? 0.15 : metalish ? 0.35 : 0.62, life: 2.6, dir: h.normal, speed: 1.1 });
    this._hitFx(h.point, h.normal, top, rn, res);
    Engine.points[0].position.copy(h.point).addScaledVector(h.normal, 0.35); Engine.points[0].color.set((HITFX[top] || HITFX._).g); Engine.points[0].intensity = this._flashI = metalish || res.lamp || res.byMat.screen ? 16 : 10; Engine.points[0].distance = 5; this._flashT = this._flashMax = 0.08;
    if (!play) return;
    const snd = res.glass ? 'glass_big' : res.crackGlass && top === 'glass' ? 'glass_small' : SND[top] || 'concrete';   // ガラスは 1発目 ひび(小さい音)・2発目 割れる
    Sound.play(snd, { vol: 0.9, dist, pan, minGap: 0.04 });
    if (res.lamp) { Sound.play('glass_small', { dist, pan }); Sound.play('zap', { vol: 0.7, dist, pan }); }
    if (res.byMat.screen) Sound.play('zap', { vol: 0.6, dist, pan });
    if (res.bsnd) Sound.play(res.bsnd, { vol: 0.9, dist, pan, minGap: 0.25 });   // 物ごとの音(ピアノ・ピンなど)
    if (res.once) Sound.play(res.once, { vol: 0.8, dist, pan, minGap: 1 });
    if (res.pillar) Sound.play('pillar_crack', { vol: 0.9, dist, pan, minGap: 0.2 });
    if (res.rack) Sound.play('electric_big', { vol: 0.7, dist, pan, minGap: 0.3 });
    if (res.n >= 6) Sound.play('debris', { vol: 0.45, dist: dist + 2, pan, minGap: 0.15 });
    if (Sound.hit) Sound.hit(res.n, { dist, pan });   // 音係: 1発で こわれた数に 合わせて 重さを 足す
    Engine.shake(Math.min(0.6, 0.07 + res.n * 0.03));   // 1発ごとの 手ごたえ(欠けただけでも 少し ゆれる)
    if (res.n >= 8 || res.glass) Engine.hitStop(0.035);
    if (res.glitter && res.glass >= 18) Sound.play('glass_rain', { vol: Math.min(1, 0.5 + res.glass * 0.01), dist, pan, minGap: 0.5 });   // ガラスが 一気に 降る
    if ((res.byMat.paint || 0) + (res.byMat.metal || 0) + (res.byMat.chrome || 0) >= 5) Sound.play('metal_crush', { vol: 0.8, dist, pan, minGap: 0.35 });   // 車・金庫が ひしゃげる
    if (res.glitter) for (const g of res.glitter) {   // ガラスが 割れた: きらきら光る 小さな粒が 飛び散る
      _v.set(g[0], g[1], g[2]); const n = Math.min(48, 16 + g[3] * 2);
      Fx.sparks(_v, n, 0xffffff, { speed: 3.2, gravity: 0.9, up: 0.7, life: 1.0, normal: h.normal, tw: 1, size: 0.035, streak: 0.012 });
      Fx.sparks(_v, n >> 1, 0xbfe6ff, { speed: 2.0, gravity: 0.5, up: 0.5, life: 1.4, tw: 1, size: 0.03, streak: 0.008 });
      Fx.glow(_v, 0xdff2ff, Math.min(1.8, 0.7 + g[3] * 0.06), 0.16, { power: 0.9 });
    }
    if (res.glassCrack) { const g = res.glassCrack; Fx.glassCrack(_v.set(g.x, g.y, g.z), _v2.set(g.nx, g.ny, g.nz), g.size, g.ci); }
    const sc = Score.onDestroy({ pts: res.pts, countAs: 0 }, false);
    // ガラスに ひびを入れた・割ったときは 材質に関係なく 点数の字を 出さない(車の窓・ほかの物と一緒でも。点数は 入る)
    const isGlass = !!(res.glass || res.crackGlass);
    if (res.glass) Fx.glassCrackClear((ci) => { const b = World.bodies[World.body[ci]]; return !b || b.broken; });   // 割れた板の ひびの模様は すぐ消す
    if (!isGlass) UI.float(sx, sy - 30 * Engine.s, '+' + sc.pts, res.n >= 10 ? 'big' : '');
    if (sc.combo % 50 === 0 && !(UI._hintT > 0) && !(UI._bigT > 0)) { if (UI.comboBig(sc.combo)) Audio.play('comboBig'); }   // 大きなコンボの字は 50ごとだけ(画面をふさがない)
    if (this.timeLeft < 0.8 && !this.finalSlow) { this.finalSlow = true; Engine.slowMo(0.7, 0.3, true); Audio.setSlow(true); }
  },

  // 支えを失って 落ちはじめた(柱・天井・家具)
  onRelease(n, c) {
    const play = this.state === 'play' || this.state === 'finish';
    if (play) { const sc = Score.onDestroy({ pts: n * 12, countAs: 0 }, true); if (n >= 10 && !(this.crumbleT > 0) && !this.finale) UI.float(Engine.w / 2, Engine.h * 0.42, '+' + sc.pts, 'chain'); }
    if (n >= 25) {
      if (play) {
        const dd = Engine.camera.position.distanceTo(c) * 0.5;
        this.collapses++; Sound.play('crumble', { vol: 1.0, dist: dd }); Sound.play('ceiling_fall', { vol: 0.85, dist: dd, minGap: 0.3 });
        setTimeout(() => Sound.play('rubble_trickle', { vol: 0.5, dist: dd + 2 }), 1300);
      }
      // 続けて 崩れるとき(1.5秒以内)は 文字と音だけ。スロー・寄り・光は 間をあける(10面が うるさくならないように)
      const nowT = performance.now(), calm = nowT - (this._bigAt || -1e9) < 1500;
      Engine.shake(calm ? CONFIG.SHAKE_BIG * 0.5 : CONFIG.SHAKE_BIG); this._rumbleT = calm ? 0.6 : 1.2;
      if (!calm && play) {
        this._bigAt = nowT;
        if (!(this.crumbleT > 0) && !this.finale) this._bigFx(c, Math.min(1, (n - 25) / 80));
        this._lightPop(c, 0xffd8a8, 22, 0.18);
        if (Engine.slowMo(0.55, 0.42)) { Audio.setSlow(true); this._unslowT = 0.6; }
      }
      if (play && !(this.crumbleT > 0) && !this.finale) UI.big(n >= 80 ? 'だいほうかい!' : 'くずれた!', 'gold', 1.1);   // クリアの 崩れの間は 出さない
    } else if (n >= 6 && play) { Sound.play('concrete', { vol: 0.7, dist: 6 }); Engine.shake(0.35); }
  },
  onLand(p, speed, mat, vol, i, d) {
    if (this._landBudget <= 0) return;
    this._landBudget--;
    const M = MAT[mat] || MAT.plaster, big = vol > 0.02;
    Dust.puff(p, big ? 8 : 3, { color: M.dust, size: big ? 0.55 : 0.3, alpha: big ? 0.45 : 0.3, life: big ? 2.8 : 1.6, up: 0.25, speed: big ? 1.3 : 0.6 });
    if (this.state === 'play' || this.state === 'finish') {
      const dist = Engine.camera.position.distanceTo(p);
      const lb = World.bodies[World.body[i]], ls = lb && lb.landSnd;
      if (ls && speed > 3 && !lb._landed) { lb._landed = true; Sound.play(ls, { vol: 1, dist, minGap: 0.3 }); }   // 落ちたときの音(シャンデリアなど・1回)
      if (big) Sound.play('heavy_land', { vol: Math.min(1, 0.3 + speed * 0.08), dist, minGap: 0.06 });
      if (vol > 0.08 && speed > 5) Sound.play('debris_big', { vol: Math.min(1, 0.4 + vol * 3), dist, minGap: 0.25 });   // 重い がれき
      else Sound.play(mat === 'glass' || mat === 'lamp' ? 'shards' : 'debris', { vol: 0.35, dist, minGap: 0.08 });
      if (big && speed > 5) Engine.shake(Math.min(0.4, vol * 4));
      const mm = mat === 'metal' || mat === 'chrome' || mat === 'paint' || mat === 'gold';
      if (mm && speed > 3.5) Fx.sparks(p, big ? 14 : 6, 0xffb060, { speed: 3.5, life: 0.4, up: 0.4, streak: 0.045 });   // 金属が 床に ぶつかると 火花
      if (big && speed > 6 && Fx.waves && Fx.waves.every((w) => w.t <= 0)) Fx.wave(p, 1.2 + vol * 6, 0xd8c8b0, 0.35, 0.25);   // あいているときだけ(大きな崩れの 輪を じゃましない)
    }
    // 強く落ちた重い物は 下の物を少し壊し、自分も割れる
    const st = M.st;
    if ((st && speed > 3.5 && Math.random() < 0.8) || (big && speed > 6.5 && Math.random() < 0.5)) {
      if (big && speed > 6.5) World.blast(_v.set(p.x, p.y - 0.05, p.z), UP, 0.26, { max: 3, power: 0.4, noFlash: true });
      World._pulverize(i, p, UP, 0.45); d.dead = true;
    }
  },

  // ---------- 毎コマ ----------
  update(dt) {
    const st = this.state;
    if (st === 'countdown') {
      this.countT -= dt;
      const n = Math.ceil(this.countT / (CONFIG.COUNTDOWN / 3));
      if (this.countT <= 0) { UI.countdown('こわせ!'); Audio.play('go'); this.beginPlay(); setTimeout(() => UI.countdown(null), 500); }
      else { const t = String(Math.max(1, n)); if (t !== this._cd) { this._cd = t; UI.countdown(t); Audio.play('count'); } }
    }
    if (st === 'play' && this.crumbleT > 0) {
      this.crumbleT -= dt;
      if (this._sinkAt != null && this.crumbleT <= (this.finale ? 2.6 : 1.5) - this._sinkAt) { this._sinkAt = null; World.startSink(this.areaNo, this.finale, this.finale ? 99 : 4.5); if (this.finale) this._sinkDust(); }
      if (this.crumbleT <= 0) { this.crumbleT = 0; this._afterCrumble(); }
    }
    else if (st === 'play' && this.moveT > 0) { this._moveStep(dt); }
    else if (st === 'play') {
      this._playT += dt;
      this.timeLeft -= dt;
      // ふつうモードだけ: 残り5秒で あと少し(2個以下)なら、部屋ごとに1回 おまけ +5秒(ゆっくりの人を 助ける。速い人には 出ない)
      if (!this.oni && this.areas && !this._passed && !this._helped && this.timeLeft < 5 && this.timeLeft > 0 && !(this.crumbleT > 0)) {
        const nl = Math.max(this.areaLeftItems(this.areaNo), World.targetsLeft(this.areaNo));
        if (nl > 0 && nl <= 2) { this._helped = true; this.timeLeft += 5; this.timeMax = Math.max(this.timeMax || 0, this.timeLeft); UI.big('おまけ +5秒!', 'あと すこし!', 1.0); Audio.play('star'); }
      }
      this._checkArea();
      if (this.auto && this.areas) { const n1 = Math.max(this.areaLeftItems(this.areaNo), World.targetsLeft(this.areaNo)); if (n1 === 1 && !this._one) { this._one = { t: this._playT, r: this._leftReport() }; } else if (n1 > 1) this._one = null; }
      Score.step(dt);
      const sec = Math.ceil(this.timeLeft);
      if (sec <= 5 && sec !== this._tick && sec > 0) { this._tick = sec; Audio.play('tick'); }
      if (this.timeLeft <= 0 && this._passed && !(this.crumbleT > 0)) { this.timeLeft = 0; this._goNext = true; this._checkArea(); }
      if (this.timeLeft <= 0 && !(this.crumbleT > 0)) { this.timeLeft = 0; if (this.auto) console.log('RESULT LEFT', JSON.stringify(this._leftReport()), this._one ? 'さいごの1個になってから ' + (this._playT - this._one.t).toFixed(1) + '秒' : ''); this.finish(); }
    }
    if (st === 'finish') { this.finishT -= dt; if (this.finishT <= 0) this.showResult(); }
    this._landBudget = 5;
    World.solve();
    World.step(dt);
    Dust.update(dt);
    // 照明が減ると 部屋が暗くなる
    const lo = Math.max((this.stage && this.stage.minLight) || 0.25, this.finale ? 0.8 : 0), k = World.lampsTotal ? lo + (1 - lo) * World.lampsAlive / World.lampsTotal : 1;   // minLight = 照明を全部壊しても これより暗くしない(面ごと)
    this._lightK += (k - this._lightK) * Math.min(1, dt * 4);
    this.spot.intensity = this.spotBase * this._lightK;
    for (let i = 1; i < 3; i++) Engine.points[i].intensity = (Engine.points[i].userData.base || 0) * this._lightK;
    Engine.hemi.intensity = Engine.hemiBase * (0.4 + 0.6 * this._lightK);
    Dust.setLight(0.45 + 0.55 * this._lightK);
    if (this._rumbleT > 0) { this._rumbleT -= dt; Engine.shake(0.05); }
    if (this._unslowT > 0) { this._unslowT -= dt; if (this._unslowT <= 0) Audio.setSlow(false); }
    // 自動で撃つ(確かめ用): 画面のあちこちをタップ
    if (this.auto && st === 'play' && !(this.crumbleT > 0) && !(this.moveT > 0)) {
      this.autoT += dt;
      const rate = parseFloat(hashValue('rate')) || CONFIG.AUTO_SHOTS_PER_SEC;
      while (this.autoT >= 1 / rate) {
        this.autoT -= 1 / rate;
        const top = 90 * Engine.s;
        const tp = Math.random() < (parseFloat(hashValue('aim')) || 0.6) && this._autoTarget();   // 人のように のこっている物を ねらう(#aim=0.6)   // 半分ちかくは ねらう物を ねらう(人が遊ぶのに近づける)
        if (tp) this.shoot(tp[0], tp[1]);
        else this.shoot(15 + Math.random() * (Engine.w - 30), top + Math.random() * (Engine.h - top - 15));
      }
    }
    if (this.demo && (st === 'title' || st === 'select')) {
      this.demoT += dt;
      if (this.demoT >= 1.4) { this.demoT = 0; this.shoot(Engine.w * (0.2 + Math.random() * 0.6), Engine.h * (0.3 + Math.random() * 0.5)); }
    }
  },

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const t0 = performance.now();
    try {
      const realDt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
      const dt = Engine.tick(realDt);
      this.acc += dt;
      let steps = 0;
      while (this.acc >= CONFIG.DT && steps < 3) { this.update(CONFIG.DT); this.acc -= CONFIG.DT; steps++; }
      if (steps === 3) this.acc = 0;
      UI.update(realDt, this.state === 'pause');
      Fx.update(dt, realDt); if (World.state) Fx.glassCrackSync(World.state);
      if (this._flashT > 0) { this._flashT -= realDt; Engine.points[0].intensity = this._flashT <= 0 ? 0 : (this._flashI || 6) * Math.pow(this._flashT / (this._flashMax || 0.07), 1.5); }   // すっと 消える
      this._updateMarks(realDt);
      this._updateHeat(realDt);
      this._updateHalos(realDt);
      Engine.updateCamera(realDt);
      if (this.state === 'play' || this.state === 'countdown' || this.state === 'finish') UI.hud(Score.score, this.timeLeft, this.areas ? this.areaProgress() : World.ratio(), Score.combo, Score.comboLeft(), realDt, this.areas ? this.goalText() : '', this.timeMax);
      if (Engine.shouldRender(realDt)) Engine.render();
      const ms = performance.now() - t0;
      if (this.state === 'play') { const q = Engine.measure(ms, realDt); if (q) this._applyQuality(); }
      this._frameMs = this._frameMs * 0.9 + ms * 0.1;
      Engine.fps = Engine.fps * 0.95 + (1 / Math.max(0.001, realDt)) * 0.05;
      if (((now / 500) | 0) !== this._statT) { this._statT = (now / 500) | 0; window.__stats = Object.assign(this._statsLine(), { state: this.state, timeLeft: +this.timeLeft.toFixed(1) }); }
    } catch (e) { console.error(e); }
  },
};

Game.init().catch((e) => { console.error(e); Fallback.show(String(e)); });
