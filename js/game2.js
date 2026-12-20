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
const _v = new THREE.Vector3(), _ro = new THREE.Vector3(), _rd = new THREE.Vector3(), _ndc = new THREE.Vector2();
const hit = { i: -1, t: 0, point: new THREE.Vector3(), normal: new THREE.Vector3() };
const ray = new THREE.Raycaster();
const SPARK = { metal: 0xffb066, glass: 0xffffff, lamp: 0xffffff, screen: 0x9fd0ff, led: 0x9fffb0 };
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
    World.events = {
      onRelease: (n, c) => this.onRelease(n, c),
      onLand: (p, speed, mat, vol, i, d) => this.onLand(p, speed, mat, vol, i, d),
      onPoof: (p, mat) => Dust.puff(p, 3, { color: (MAT[mat] || MAT.plaster).dust, size: 0.4, alpha: 0.35 }),
      onTinkle: (glass) => Sound.play(glass ? 'shards' : 'debris', { vol: 0.25, minGap: 0.12, dist: 6 }),
    };
    UI.init({
      onPlay: () => { this._unlock(); Audio.play('ui'); if (STAGES.length === 1 || !Object.keys(Records.allBest()).length) this.startStage(1); else this.toSelect(); },
      onContinue: () => { this._unlock(); this.startStage(1); },
      onBack: () => { Audio.play('ui'); this.toTitle(); },
      onPause: () => this.pause(),
      onResume: () => this.resume(),
      onRetry: () => { Audio.play('ui'); this.startStage(this.stageNo); },
      onToSelect: () => { Audio.play('ui'); this.toSelect(); },
      onNext: () => { Audio.play('ui'); this.startStage(this.stageNo < STAGES.length ? this.stageNo + 1 : 1); },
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
    World.hpMul = st.hp || 1;   // 面ごとの固さ(1面 = 1)
    const bk = st.backdrop || 'night';
    if (bk !== this._bk) { this._bk = bk; Engine.scene.remove(this.backdrop); this.backdrop = makeBackdrop(bk); Engine.scene.add(this.backdrop); }
    Engine.scene.fog.color.set((st.light && st.light.bg) || '#07080c');
    const K = makeKit();
    K.add(st.roomKind || 'room', 0, 0, 0, st.room);
    for (const it of st.items) K.add(it[0], it[1], it[2], it[3] || 0, it[4] || {});
    World.load(K);
    Engine.setCamera(st.camera); Engine.setLight(st.light);
    Engine.camera.near = (st.camera && st.camera.near) || 0.45; Engine.camera.updateProjectionMatrix();   // 目の前まで飛んできた破片で 画面がふさがらないように
    const s = st.spot || {}; this.spot.position.fromArray(s.pos || [0, 3, -5]); this.spot.target.position.fromArray(s.target || [0, 0, -6]);
    this.spot.angle = s.angle || 1.1; this.spotBase = s.power || 60; this.spot.intensity = this.spotBase;
    Dust.clear(); Fx.clear();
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
    UI.cards(STAGES, Records.allBest(), Records.allStars(), STAGES.length, (n) => { Audio.play('ui'); this.startStage(n); });
    UI.show('select');
  },
  async startStage(no) {
    if (this._loading) return;
    this._loading = true;
    const st = STAGES[no - 1]; this.stage = st; this.stageNo = no; this.demo = false;
    this.state = 'loading'; Input.enabled = false; Engine.renderMode = 'menu';
    Audio.stopBGM(0.3);
    UI.loading(st.title, st.sub); UI.show('loading');
    await new Promise((r) => setTimeout(r, 30));
    const bgmP = Audio.prepareBGM(st.bgm, Engine.quality === 'low');
    this.buildStage(st);
    await bgmP;
    Score.reset(World.total);
    this.timeLeft = st.time || CONFIG.STAGE_TIME; this.countT = CONFIG.COUNTDOWN; this.shots = 0; this.misses = 0; this.snapped = 0; this.collapses = 0; this.finalSlow = false;
    Engine.resetMeasure(); Engine.timeScale = 1; Engine.slowT = 0; Engine.hitStopT = 0; Engine.renderMode = 'play';
    UI.show('play'); UI.hud(0, this.timeLeft, 0, 0, 0, 0); UI.countdown('3');
    this.state = 'countdown'; this._loading = false;
  },
  beginPlay() {
    this.state = 'play'; Input.enabled = true; Input.clear(); UI.countdown(null); this._playT = 0;
    Audio.startBGM(CONFIG.BGM_VOL * 0.8);
    if (!Records.hintShown()) { UI.hint('どこでも タップ! なぞると 連射', 2.8); Records.setHintShown(); }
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
  finish() {
    this.state = 'finish'; Input.enabled = false; this.finishT = CONFIG.FINISH_LINGER + 0.6;
    Audio.play('finish'); Audio.stopBGM(0.6); UI.big('おしまい!', '', 1.6);
  },
  showResult() {
    this.state = 'result'; Engine.renderMode = 'menu';
    const ratio = World.ratio(), stars = Score.stars(ratio), st = this.stage;
    const { newBest } = Records.save(st.id, Score.score, stars);
    Audio.play('result');
    UI.result({ title: st.title, ratio, score: Score.score, best: Records.best(st.id), newBest, stars, maxCombo: Score.maxCombo, chain: this.collapses,
      perfect: false, perfectBonus: 0, isLast: this.stageNo >= STAGES.length, king: false, onStar: () => Audio.play('star') });
    const sub = document.getElementById('resSub'); if (sub) sub.textContent = 'さいだい ' + Score.maxCombo + 'コンボ ・ 大くずれ ' + this.collapses + '回';
    if (this.auto) console.log('RESULT', JSON.stringify(this._statsLine()));
  },
  _statsLine() {
    const r = Engine.renderer.info.render;
    return { ratio: +World.ratio().toFixed(3), score: Score.score, shots: this.shots, misses: this.misses, missRate: this.shots ? +(this.misses / this.shots).toFixed(3) : 0, snapped: this.snapped, collapses: this.collapses,
      chunks: World.N, destroyed: World.destroyed, total: World.total, dyn: World.dynCount(), frags: World.liveFrags(), drawCalls: r.calls, tris: r.triangles, fps: Math.round(Engine.fps), ms: +this._frameMs.toFixed(2), quality: Engine.quality };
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
    const M = MAT[top] || MAT.plaster, dist = h.t;
    const rn = res.n + res.chip * 0.5;
    Dust.puff(h.point, Math.min(16, 5 + rn), { color: M.dust, size: 0.45 + Math.min(0.5, rn * 0.04), alpha: top === 'glass' ? 0.15 : 0.62, life: 2.6, dir: h.normal, speed: 1.0 });
    Fx.sparks(h.point, top === 'metal' ? 26 : 12, SPARK[top] || 0xfff0d0, { speed: 4, normal: h.normal, life: 0.35 });
    Engine.points[0].position.copy(h.point).addScaledVector(h.normal, 0.3); Engine.points[0].color.set(top === 'metal' ? 0xffa050 : 0xffe0b0); Engine.points[0].intensity = 6; Engine.points[0].distance = 4; this._flashT = 0.06;
    if (!play) return;
    const snd = res.glass ? 'glass_big' : SND[top] || 'concrete';
    Sound.play(snd, { vol: 0.9, dist, pan, minGap: 0.04 });
    if (res.lamp) { Sound.play('glass_small', { dist, pan }); Sound.play('zap', { vol: 0.7, dist, pan }); }
    if (res.byMat.screen) Sound.play('zap', { vol: 0.6, dist, pan });
    if (res.bsnd) Sound.play(res.bsnd, { vol: 0.9, dist, pan, minGap: 0.25 });   // 物ごとの音(ピアノ・ピンなど)
    if (res.once) Sound.play(res.once, { vol: 0.8, dist, pan, minGap: 1 });
    if (res.pillar) Sound.play('pillar_crack', { vol: 0.9, dist, pan, minGap: 0.2 });
    if (res.rack) Sound.play('electric_big', { vol: 0.7, dist, pan, minGap: 0.3 });
    if (res.n >= 6) Sound.play('debris', { vol: 0.45, dist: dist + 2, pan, minGap: 0.15 });
    Engine.shake(Math.min(0.5, res.n * 0.025));
    if (res.n >= 8 || res.glass) Engine.hitStop(0.035);
    const sc = Score.onDestroy({ pts: res.pts, countAs: 0 }, false);
    UI.float(sx, sy - 30 * Engine.s, '+' + sc.pts, res.n >= 10 ? 'big' : '');
    if (sc.combo % 50 === 0) { if (UI.comboBig(sc.combo)) Audio.play('comboBig'); }   // 大きなコンボの字は 50ごとだけ(画面をふさがない)
    if (this.timeLeft < 0.8 && !this.finalSlow) { this.finalSlow = true; Engine.slowMo(0.7, 0.3, true); Audio.setSlow(true); }
  },

  // 支えを失って 落ちはじめた(柱・天井・家具)
  onRelease(n, c) {
    const play = this.state === 'play' || this.state === 'finish';
    if (play) { const sc = Score.onDestroy({ pts: n * 12, countAs: 0 }, true); if (n >= 10) UI.float(Engine.w / 2, Engine.h * 0.42, '+' + sc.pts, 'chain'); }
    if (n >= 25) {
      if (play) {
        const dd = Engine.camera.position.distanceTo(c) * 0.5;
        this.collapses++; Sound.play('crumble', { vol: 1.0, dist: dd }); Sound.play('ceiling_fall', { vol: 0.85, dist: dd, minGap: 0.3 });
        setTimeout(() => Sound.play('rubble_trickle', { vol: 0.5, dist: dd + 2 }), 1300);
      }
      Engine.shake(CONFIG.SHAKE_BIG); this._rumbleT = 1.2;
      if (play && Engine.slowMo(0.55, 0.42)) { Audio.setSlow(true); this._unslowT = 0.6; }
      if (play) UI.big(n >= 80 ? 'だいほうかい!' : 'くずれた!', 'gold', 1.1);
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
      else Sound.play(mat === 'glass' || mat === 'lamp' ? 'shards' : 'debris', { vol: 0.35, dist, minGap: 0.08 });
      if (big && speed > 5) Engine.shake(Math.min(0.4, vol * 4));
    }
    // 強く落ちた重い物は 下の物を少し壊し、自分も割れる
    const st = M.st;
    if ((st && speed > 3.5 && Math.random() < 0.8) || (big && speed > 6.5 && Math.random() < 0.5)) {
      if (big && speed > 6.5) World.blast(_v.set(p.x, p.y - 0.05, p.z), UP, 0.26, { max: 3, power: 0.4 });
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
    if (st === 'play') {
      this._playT += dt;
      this.timeLeft -= dt;
      Score.step(dt);
      const sec = Math.ceil(this.timeLeft);
      if (sec <= 5 && sec !== this._tick && sec > 0) { this._tick = sec; Audio.play('tick'); }
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.finish(); }
    }
    if (st === 'finish') { this.finishT -= dt; if (this.finishT <= 0) this.showResult(); }
    this._landBudget = 5;
    World.solve();
    World.step(dt);
    Dust.update(dt);
    // 照明が減ると 部屋が暗くなる
    const lo = (this.stage && this.stage.minLight) || 0.25, k = World.lampsTotal ? lo + (1 - lo) * World.lampsAlive / World.lampsTotal : 1;   // minLight = 照明を全部壊しても これより暗くしない(面ごと)
    this._lightK += (k - this._lightK) * Math.min(1, dt * 4);
    this.spot.intensity = this.spotBase * this._lightK;
    for (let i = 1; i < 3; i++) Engine.points[i].intensity = (Engine.points[i].userData.base || 0) * this._lightK;
    Engine.hemi.intensity = Engine.hemiBase * (0.4 + 0.6 * this._lightK);
    Dust.setLight(0.45 + 0.55 * this._lightK);
    if (this._rumbleT > 0) { this._rumbleT -= dt; Engine.shake(0.05); }
    if (this._unslowT > 0) { this._unslowT -= dt; if (this._unslowT <= 0) Audio.setSlow(false); }
    // 自動で撃つ(確かめ用): 画面のあちこちをタップ
    if (this.auto && st === 'play') {
      this.autoT += dt;
      const rate = parseFloat(hashValue('rate')) || CONFIG.AUTO_SHOTS_PER_SEC;
      while (this.autoT >= 1 / rate) {
        this.autoT -= 1 / rate;
        const top = 90 * Engine.s;
        this.shoot(15 + Math.random() * (Engine.w - 30), top + Math.random() * (Engine.h - top - 15));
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
      Fx.update(dt, realDt);
      if (this._flashT > 0) { this._flashT -= realDt; if (this._flashT <= 0) Engine.points[0].intensity = 0; }
      Engine.updateCamera(realDt);
      if (this.state === 'play' || this.state === 'countdown' || this.state === 'finish') UI.hud(Score.score, this.timeLeft, World.ratio(), Score.combo, Score.comboLeft(), realDt);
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
