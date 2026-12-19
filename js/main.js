// 起動と流れ(設計書 7-5 main): 状態(title / select / loading / countdown / play / finish / result / pause)・固定 1/60 のループ・撃つ→壊す→巻きこむ の配線。
import * as THREE from '../vendor/three/build/three.module.js';
import { CONFIG, HASH, hashValue } from './config.js';
import { Engine } from './engine.js';
import { Input } from './input.js';
import { Parts } from './parts.js';
import { World } from './world.js';
import { Damage } from './damage.js';
import { Chain } from './chain.js';
import { Debris } from './debris.js';
import { Fx } from './fx.js';
import { Gun } from './gun.js';
import { Audio } from './audio.js';
import { SFX } from './audio-sfx.js';
import { Score } from './score.js';
import { UI } from './ui.js';
import { Records } from './records.js';
import { Fallback } from './fallback.js';
import { STAGES } from './stages/index.js';

const UP = new THREE.Vector3(0, 1, 0);
const _scr = {}, _v = new THREE.Vector3(), _n = new THREE.Vector3(), _list = [];
const hit = { obj: null, point: null, normal: new THREE.Vector3(), floor: false };

export const Game = {
  state: 'boot', stage: null, stageNo: 1, timeLeft: 60, countT: 0, finishT: 0, resumeT: 0,
  auto: HASH.has('auto'), autoT: 0, demoT: 0, demo: false,
  perfect: false, finalSlow: false, tickSec: -1, acc: 0, last: 0, _loading: false, _frameMs: 0,
  lamps: [], hinted: false,

  async init() {
    if (HASH.has('sfx')) { this.sfxPage(); return; }   // 音の確認ページ(#sfx)。ゲームは始めない
    const app = document.getElementById('app');
    const ok = Engine.init(app);
    if (!ok) { Fallback.show('no-webgl'); window.__game = this; return; }
    Parts.setGlassAlpha(Engine.prof.glassAlpha);
    World.init(Engine.scene);
    Debris.init(Engine.scene, Engine.prof);
    Fx.init(Engine.scene, document.getElementById('fxLayer'), Engine.prof);
    Gun.init(Engine.camera);
    Audio.init();
    Engine.shakeWeak = Records.shake() === 'weak';
    Input.init(Engine.renderer.domElement);
    Input.onShot = (x, y) => this.shoot(x, y);
    Input.isDead = (x, y) => UI.isDead(x, y);
    UI.init({
      onPlay: () => { Audio.unlock(); Audio.play('ui'); if (!Object.keys(Records.allBest()).length) this.startStage(1); else this.toSelect(); },   // はじめての人は すぐステージ1へ
      onContinue: () => { Audio.unlock(); Audio.play('ui'); this.startStage(Math.min(STAGES.length, Records.last() + 1)); },
      onBack: () => { Audio.play('ui'); this.toTitle(); },
      onPause: () => this.pause(),
      onResume: () => this.resume(),
      onRetry: () => { Audio.play('ui'); this.startStage(this.stageNo); },
      onToSelect: () => { Audio.play('ui'); this.toSelect(); },
      onNext: () => { Audio.play('ui'); this.startStage(this.stageNo < STAGES.length ? this.stageNo + 1 : 1); },
      onSound: () => { Audio.unlock(); Audio.setMuted(!Audio.muted); UI.setSound(!Audio.muted); if (!Audio.muted) Audio.play('ui'); },
      onShake: (v) => { Records.setShake(v); Engine.shakeWeak = v === 'weak'; UI.setShake(v); },
      onQuality: (v) => { Records.setQuality(v); UI.setQuality(v); if (v === 'low') { Engine.autoQ = false; Engine.setQuality('low'); this._applyQuality(); } else { Engine.autoQ = true; } },
    });
    UI.setSound(!Audio.muted); UI.setShake(Records.shake()); UI.setQuality(Records.quality() === 'low' ? 'low' : 'auto');
    // 最初のタップで音の装置を作る(iPhone)
    const first = () => { Audio.unlock(); };
    document.addEventListener('pointerdown', first, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state === 'play') this.pause(); });
    addEventListener('keydown', (e) => {
      if (e.key === ' ') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.resume(); }
      const d = parseInt(e.key, 10); if (!isNaN(d) && d >= 1 && d <= STAGES.length && (this.state === 'title' || this.state === 'select' || this.state === 'result')) this.startStage(d);
    });
    // 巻きこみ係の配線
    Chain.onHit = (t, p, dmg, rec) => this.applyHit(t, p, UP, dmg, 'chain');
    Chain.onLand = (rec, breaks) => this.onLand(rec, breaks);
    Chain.onExplode = (o) => this.onExplode(o);
    Chain.onCollapse = (w) => this.onCollapse(w);

    window.__game = { Game: this, Engine, World, Chain, Debris, Fx, Audio, Score, UI, Records, STAGES, THREE };
    if (window.__fbReason === 'timeout') { const fb = document.getElementById('fallback'); if (fb) fb.classList.add('hidden'); window.__fbReason = ''; }   // 遅れて読みこめた: 代わりの画面を消す
    window.__stats = { fps: 0, ms: 0, objects: 0, alive: 0, destroyed: 0, score: 0, debris: 0, drawCalls: 0, state: '' };

    // アドレスの印
    const stageN = parseInt(hashValue('stage'), 10);
    if (HASH.has('play')) await this.startStage(isNaN(stageN) ? 1 : Math.min(STAGES.length, Math.max(1, stageN)));
    else if (HASH.has('select')) { await this.demoLoad(); this.toSelect(); }
    else await this.toTitle();
    requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  },

  // 音の確認ページ(設計書 5-4): 音の名前のボタンが並ぶだけ。スマホで押して聞く
  sfxPage() {
    window.__game = { sfx: true, Audio };
    Audio.init(); Audio.muted = false;
    document.body.className = 'st-sfx';
    for (const id of ['title', 'select', 'loading', 'hud', 'pause', 'result', 'floats']) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }
    const wrap = document.createElement('div');
    wrap.id = 'sfxPage';
    wrap.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#0b0a12;color:#fff;padding:16px;font:16px/1.4 system-ui,sans-serif;z-index:50;-webkit-overflow-scrolling:touch';
    wrap.innerHTML = '<h2 style="margin:4px 0 10px;font-size:20px">音の確認(' + Object.keys(SFX).length + '種)</h2><p style="margin:0 0 12px;color:#aaa;font-size:14px">ボタンを押すと その音が鳴ります。ピアノ・金管は押すたびに音階が変わります。</p>';
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px';
    let note = 0, combo = 0;
    for (const name of Object.keys(SFX)) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = name;
      b.style.cssText = 'padding:12px 4px;font-size:15px;font-weight:700;border:0;border-radius:10px;background:#2a2740;color:#ffe066';
      b.addEventListener('click', () => { Audio.unlock(); note = (note + 1) % 8; combo = name === 'combo' ? combo + 1 : combo; setTimeout(() => Audio.play(name, { note, n: combo, size: 0.6 }), 10); });
      grid.appendChild(b);
    }
    wrap.appendChild(grid);
    document.body.appendChild(wrap);
  },

  _applyQuality() { Parts.setGlassAlpha(Engine.prof.glassAlpha); Debris.setQuality(Engine.prof); Fx.setQuality(Engine.prof); if (World.shadows) World.shadows.visible = Engine.prof.shadows !== false; },

  // ---------- 画面の流れ ----------
  async toTitle() {
    this.state = 'title'; Input.enabled = false; Engine.renderMode = 'menu';
    Audio.stopBGM(0.5);
    const bests = Records.allBest(), stars = Records.allStars();
    let bt = 0, st = 0; for (const s of STAGES) { bt += bests[s.id] || 0; st += stars[s.id] || 0; }
    const last = Records.last();
    UI.title({ bestTotal: bt, stars: st, starsMax: STAGES.length * 3, continueStage: last > 0 && last < STAGES.length ? last + 1 : 0, king: st === STAGES.length * 3 && STAGES.length > 0 });
    UI.show('title');
    if (!World.stage || World.stage !== STAGES[0] || World.alive < World.total * 0.5) await this.demoLoad();
    this.demo = true;
  },
  async demoLoad() {
    if (this._loading) return;
    this._loading = true;
    const st = STAGES[0];
    Engine.setCamera(st.camera); Engine.setLight(st.light);
    Debris.clear(); Fx.clear(); Chain.clear();
    await World.load(st, null);
    this.stage = st; this.lamps = World.objects.filter((o) => o.mat === 'lamp');
    this._loading = false;
  },
  toSelect() {
    this.state = 'select'; Input.enabled = false; Engine.renderMode = 'menu'; this.demo = true;
    Audio.stopBGM(0.5);
    UI.cards(STAGES, Records.allBest(), Records.allStars(), Records.opened(), (n) => { Audio.play('ui'); this.startStage(n); });
    UI.show('select');
  },

  async startStage(no) {
    if (this._loading) return;
    this._loading = true;
    const st = STAGES[no - 1];
    this.stage = st; this.stageNo = no; this.demo = false;
    this.state = 'loading'; Input.enabled = false; Engine.renderMode = 'menu';
    Audio.stopBGM(0.3);
    UI.loading(st.title, st.sub); UI.show('loading');
    const bar = document.getElementById('loadBar');
    Engine.setCamera(st.camera); Engine.setLight(st.light);
    Debris.clear(); Fx.clear(); Chain.clear();
    const bgmP = Audio.prepareBGM(st.bgm, Engine.quality === 'low');
    await World.load(st, (k) => { bar.style.width = Math.round(k * 100) + '%'; });
    await bgmP;
    this.lamps = World.objects.filter((o) => o.mat === 'lamp');
    Score.reset(World.total);
    this._burst = null;
    this.timeLeft = st.time || CONFIG.STAGE_TIME; this.countT = CONFIG.COUNTDOWN; this.perfect = false; this.finalSlow = false; this.tickSec = -1; this.hinted = false; this._finalHinted = false;
    Engine.resetMeasure(); Engine.timeScale = 1; Engine.slowT = 0; Engine.hitStopT = 0; Engine.renderMode = 'play';
    this.updateLight();
    UI.show('play'); UI.hud(0, this.timeLeft, 0, 0, 0, 0); UI.countdown('3');
    Audio.setBGMRate(1);
    this.state = 'countdown';
    this._loading = false;
  },

  beginPlay() {
    this.state = 'play'; Input.enabled = true; Input.clear(); UI.countdown(null);
    this._wobbly = []; this._playT = 0; this._brkT = 0; this._gapMax = 0; this._gap15 = 0; this._gapIn = false; this._entering = []; this._waitCell = []; this._waveT = 0; this._waveShown = false; this._emT = 0; this._emMax = 0; this._em15 = 0; this._emIn = false;
    Audio.startBGM(CONFIG.BGM_VOL);
    if (this.stage.hint && !Records.hintShown()) { UI.hint(this.stage.hint, 3); Records.setHintShown(); }
  },
  pause() {
    if (this.state !== 'play' && this.state !== 'countdown') return;
    this._before = this.state; this.state = 'pause'; Input.enabled = false; Engine.renderMode = 'pause';
    UI.show('pause'); UI.countdown(null);
    if (Audio.ctx) Audio.ctx.suspend().catch(() => {});
  },
  resume() {
    if (this.state !== 'pause') return;
    Audio.unlock(); Audio.play('ui');
    UI.show('play'); Engine.renderMode = 'play';
    this.state = 'countdown'; this.countT = 1.5; this._resumeFromPause = true;
  },
  finish() {
    this.state = 'finish'; Input.enabled = false; this.finishT = CONFIG.FINISH_LINGER;
    Audio.play('finish'); Audio.stopBGM(0.6);
    UI.big('おしまい!', '', 1.5); UI.countdown(null);
  },
  onPerfect() {
    this.perfect = true; this.state = 'finish'; Input.enabled = false; this.finishT = CONFIG.PERFECT_LINGER;
    Engine.hitStop(CONFIG.HITSTOP_PERFECT); Engine.shake(CONFIG.SHAKE_HUGE);
    const bonus = Score.perfectBonus(this.timeLeft);
    UI.big('ぜんぶ壊した!', 'gold', 2.2, true);   // 出ている間は 点数の飛び出る字を出さない(重なって読めない)
    UI.float(Engine.w / 2, Engine.h * 0.56, '+' + bonus.toLocaleString('ja-JP'), 'gold');
    Audio.play('perfect'); Audio.stopBGM(0.4);
    for (let i = 0; i < 4; i++) { _v.set((Math.random() - 0.5) * 3, 1.5 + Math.random() * 1.5, -4 - Math.random() * 4); Fx.sparks(_v, 50, i % 2 ? 0xffd166 : 0xffffff, { speed: 3, gravity: 0.5, up: 1.2, life: 1.2 }); }
  },
  showResult() {
    this.state = 'result'; Engine.renderMode = 'menu';
    const ratio = Score.ratio(), stars = Score.stars(ratio), st = this.stage;
    const { newBest } = Records.save(st.id, Score.score, stars);
    Records.open(Math.min(STAGES.length, this.stageNo + 1)); Records.setLast(this.stageNo);
    const allStars = Records.allStars(); let sum = 0; for (const s of STAGES) sum += allStars[s.id] || 0;
    Audio.play('result');
    UI.result({ title: st.title, ratio, score: Score.score, best: Records.best(st.id), newBest, stars, maxCombo: Score.maxCombo, chain: Score.chainCount,
      perfect: Score.perfect, perfectBonus: Score.perfect ? Math.floor(this.timeLeft) * CONFIG.PERFECT_PER_SEC : 0, isLast: this.stageNo >= STAGES.length,
      king: sum === STAGES.length * 3, onStar: () => Audio.play('star') });
    if (this.auto) console.log('RESULT', JSON.stringify({ stage: st.id, elapsed: +((st.time || CONFIG.STAGE_TIME) - this.timeLeft).toFixed(1), total: World.total, ratio: +ratio.toFixed(3), score: Score.score, stars, maxCombo: Score.maxCombo, chain: Score.chainCount, gapMax: +(this._gapMax || 0).toFixed(1), gap15: this._gap15 || 0, emptyMax: +(this._emMax || 0).toFixed(1), empty15: this._em15 || 0, waves: (World.waves || []).filter((w) => w.fired).length, why: this._why }));
  },

  // ---------- 撃つ ----------
  shoot(cx, cy) {
    if (this.state !== 'play' && !this.demo) return;
    const demo = this.demo && this.state !== 'play';
    Gun.fire();
    if (!demo) { Audio.play('shot'); Engine.shake(CONFIG.SHAKE_SHOT); Engine.kick((cx / Engine.w - 0.5) * 2, (cy / Engine.h - 0.5) * 2); }
    World.raycast(cx, cy, hit);
    const muzzle = Gun.muzzleWorld(_v);
    if (hit.point) { Fx.tracer(muzzle, hit.point); }
    if (hit.obj) {
      Fx.ring(hit.point, false);
      if (!demo && this.timeLeft < 0.8 && !this.finalSlow) { this.finalSlow = true; Engine.slowMo(CONFIG.SLOWMO_SEC, CONFIG.SLOWMO_SCALE, true); Audio.setSlow(true); }
      this.applyHit(hit.obj, hit.point, hit.normal, 1, 'shot');
    } else if (hit.point) {
      Fx.dust(hit.point, 7);   // 部屋の壁・床・天井: 土ぼこりと「ドッ」
      if (!demo) Audio.play('wallHit', { vol: 0.7 });
    }
  },

  // 1発(または巻きこみ)のダメージ → 見た目・音・壊れる
  applyHit(obj, point, normal, amount, cause) {
    if (!obj || !obj.alive || obj.virtual) return;
    const demo = this.demo && this.state !== 'play';
    if (obj.wrecked) {   // 大破した車の残骸: 「カン」と鳴るだけ・点なし
      if (cause === 'shot' && !demo) { Audio.play('dent', { size: 2, vol: 0.6 }); Fx.sparks(point, 10, 0xffb347, { speed: 3, normal, life: 0.3 }); }
      return;
    }
    const evs = Damage.hit(obj, amount, cause);
    const snd = (name, opt) => { if (!demo) Audio.play(name, opt); };
    const size = obj.maxDim;
    let hitSound = true;
    for (const ev of evs) {
      switch (ev.type) {
        case 'dent':
          if (this._breakGlassPart(obj, point, normal, snd)) { hitSound = false; break; }   // 洗濯機の窓・画面のガラスが先に割れる
          Fx.decal(obj, point, normal, 'dent', 0.14 + size * 0.05); Fx.sparks(point, obj.mat === 'soft' ? 0 : 20, 0xffb347, { speed: 3, normal, life: 0.4 });
          if (!(obj.def && obj.def.noSquash)) this._squash(obj, normal, 0.9); snd(obj.mat === 'soft' ? 'soft' : 'dent', { size }); if (!demo) Engine.shake(0.1);
          break;
        case 'hole':
          if (obj.mat === 'wall') { break; }
          Fx.decal(obj, point, normal, 'hole', 0.1 + size * 0.04); Fx.sparks(point, 20, 0xffb347, { speed: 4, normal, life: 0.4 }); snd('metal', { size, vol: 0.7 }); if (!demo) Engine.shake(0.12);
          break;
        case 'detach': this._detach(obj, point, normal); snd('metal', { size, drop: true }); if (!demo) Engine.shake(0.15); break;
        case 'crack':
          if (this._breakGlassPart(obj, point, normal, snd)) { hitSound = false; break; }   // 絵のガラスが先に割れる
          if (obj.mat === 'firework') { Fx.decal(obj, point, normal, 'crack', 0.3 + size * 0.15); Fx.sparks(point, 12, 0xffd166, { speed: 2.5, normal, life: 0.35 }); snd('dent', { size, vol: 0.7 }); obj.group.rotation.y += 0.15; if (!demo) Engine.shake(0.2); break; }
          if (obj.mat === 'glass') { Fx.decal(obj, point, normal, 'crack', 0.3 + size * 0.12); Fx.sparks(point, 6, 0xffffff, { speed: 1.5, life: 0.25 }); snd('glassCrack', { size }); break; }   // 大きいガラス: ひび
          Fx.decal(obj, point, normal, 'crack', 0.25 + size * 0.1); if (obj.group) { obj.group.rotation.z += (Math.random() < 0.5 ? 1 : -1) * 0.02; }
          snd(obj.mat === 'stone' ? 'stone' : 'crack', { size, vol: 0.8 }); if (obj.mat === 'stone') Fx.dust(point, 6);
          break;
        case 'chip':
          if (obj.kind === 'neon') { this._neonPop(obj, point, snd); hitSound = false; break; }   // ネオンは 1発ごとに 1文字消える
          if (obj.def && obj.def.noShrink) this._chipPart(obj); else this._shrink(obj, 0.9);
          Debris.spawn(obj.box, obj.spec.color || obj.M && 0xaaaaaa, 4, { shape: obj.M.debris.shape, life: 1.5, dir: normal, size: 0.06 });
          snd(obj.mat === 'stone' ? 'stone' : 'crack', { size, vol: 0.7 }); if (obj.mat === 'stone') Fx.dust(point, 6);
          break;
        case 'swing': obj.swing = 1; obj.swingT = 0; snd('swing'); break;
        case 'drop':
          if (obj.kind === 'chandelier' && size > 2) {   // 大シャンデリア: 鎖が切れて ゆっくり落ちる
            snd('chainSnap'); snd('fallBig');
            if (!demo) { Engine.shake(CONFIG.SHAKE_BIG); Engine.slowMo(1.1, 0.4, true); Audio.setSlow(true); UI.big('落ちる!', 'gold', 1.0); }
          } else { snd('snap'); snd('fall', { size }); }
          obj.hp = 1;   // 落ちている間は生きている(床で壊れる)
          Chain.drop(obj, (obj.drop && obj.drop.damage) || 6, (obj.drop && obj.drop.radius) || 0.9, 'drop');
          break;
        case 'break': this.breakObject(obj, point, normal, cause); hitSound = false; break;
        case 'explode': Chain.scheduleExplode(obj, (obj.explode && obj.explode.delay) || 0.15); hitSound = false; break;
        case 'roll':
          if (!obj.rolling && obj.group && obj.group.position.y > 0.05) {
            if (obj.roll && obj.roll.off) { const d = obj.roll.dir || [0, 0, -1], L = Math.hypot(d[0], d[2]) || 1; obj.group.position.x += d[0] / L * obj.radius * 1.1; obj.group.position.z += d[2] / L * obj.radius * 1.1; snd('stone', { size }); }   // 台から押し出されて落ちる
            Chain.drop(obj, obj.roll && obj.roll.off ? 3 : 1, obj.radius, 'chain'); snd('fall', { vol: 0.5 }); break;
          }   // 棚の上のボールは まず落ちてから(床で転がる)
          if (!obj.rolling) {   // 撃った向きの反対(カメラから見て奥)へ転がる。ステージで dir を書けばそちらへ
            let d = obj.roll && obj.roll.dir;
            if (!d) { _n.copy(obj.center).sub(Engine.camera.position); _n.y = 0; d = [_n.x, 0, _n.z]; }
            Chain.roll(obj, d, (obj.roll && obj.roll.speed) || CONFIG.ROLL_SPEED, obj.roll && obj.roll.hitPad); snd('roll');
          }
          break;
      }
    }
    if (obj.alive && obj.maxHp >= 3 && evs.length && !demo) this._weakLook(obj);
    // 楽器: 1発ごとに その楽器の音(壊れたときは breakObject が鳴らす)。ドラ(gong)は揺れも
    if (hitSound && obj.sound && obj.alive && evs.length) { snd(obj.sound === 'harp' ? 'pluck' : obj.sound, { size, note: obj.spec.note, vol: 0.8 }); }
    if (obj.def && obj.def.shakeHit && !demo && evs.length) Engine.shake(obj.def.shakeHit);
  },

  // かたい物の「あと少し」: 半分を切ったら 色を暗く、残り1発で グラグラ揺れる
  _weakLook(obj) {
    if (!obj.group) return;
    if (!obj._dark && obj.hp <= obj.maxHp / 2) {
      obj._dark = true;
      obj.group.traverse((m) => { if (m.isMesh && m.material && m.material.color && !m.userData.dk) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.62); m.userData.dk = 1; } });
    }
    if (obj.hp === 1 && !obj._wob) { obj._wob = { t: 0, rz: obj.group.rotation.z }; (this._wobbly || (this._wobbly = [])).push(obj); }
  },
  _wobStep(dt) {
    const L = this._wobbly; if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const o = L[i];
      if (!o.alive || !o.group || o.falling) { L.splice(i, 1); continue; }
      o._wob.t += dt; o.group.rotation.z = o._wob.rz + Math.sin(o._wob.t * 22) * 0.025;
    }
  },
  // 金属の物についているガラス(tag 'glass')を先に割る。割ったら true
  _breakGlassPart(obj, point, normal, snd) {
    if (!obj.group) return false;
    const gl = obj.group.children.find((m) => m.isMesh && m.visible && m.userData.tag === 'glass');
    if (!gl) return false;
    gl.visible = false;
    const b = new THREE.Box3().setFromObject(gl);
    Debris.spawn(b, 0xdff4ff, 8, { shape: 'shard', life: 1.8, sparkle: true, dir: normal });
    Fx.sparks(point, 8, 0xffffff, { speed: 2, life: 0.3 }); Fx.ring(point, false);
    snd('glass', { size: obj.maxDim * 0.5, vol: 0.8 });
    return true;
  },
  // ネオンの文字を 1つ消す
  _neonPop(obj, point, snd) {
    if (!obj.group) return;
    const letters = obj.group.children.filter((m) => m.isMesh && m.visible && m.userData.tag === 'letter');
    const m = letters.length ? letters[(Math.random() * letters.length) | 0] : null;
    if (m) { m.visible = false; const b = new THREE.Box3().setFromObject(m); Debris.spawn(b, obj.spec.color || obj.def.color, 5, { shape: 'shard', life: 1.5, sparkle: true, size: 0.05 }); Fx.sparks(b.getCenter(_v), 10, 0xffffff, { speed: 1.5, life: 0.3 }); }
    snd('neonPop');
  },

  // へこみ: 当たった側の軸を 10% つぶす
  _squash(obj, normal, k) {
    if (!obj.group) return;
    const g = obj.group, ax = Math.abs(normal.x) > 0.5 ? 'x' : Math.abs(normal.y) > 0.5 ? 'y' : 'z';
    g.scale[ax] *= k; World.refreshBox(obj);
  },
  // 欠ける(柱・台): 大きさは変えず、飾り(tag 'chip')を 1つ外して 塊にする
  _chipPart(obj) {
    if (!obj.group) return;
    const kids = obj.group.children.filter((m) => m.isMesh && m.visible && m.userData.tag === 'chip');
    const m = kids.length ? kids[(Math.random() * kids.length) | 0] : null;
    if (m) { const b = new THREE.Box3().setFromObject(m); Debris.spawn(b, m.material.color, 5, { shape: 'chunk', life: 2.2, power: 0.6 }); m.visible = false; }
  },
  // 欠ける: 少し小さく(底はそのまま)
  _shrink(obj, k) { if (!obj.group) return; obj.group.scale.multiplyScalar(k); World.refreshBox(obj); },
  // 金属の部品が外れる: 子メッシュを1つ消して、その箱の形で破片に
  _detach(obj, point, normal) {
    if (!obj.group) return;
    let kids = obj.group.children.filter((m) => m.isMesh && m.visible && m.userData.tag !== 'body');
    const doors = kids.filter((m) => m.userData.tag === 'door'); if (doors.length) kids = doors;   // 冷蔵庫は扉が先に外れる
    const m = kids.length ? kids[(Math.random() * kids.length) | 0] : null;
    if (m) { const b = new THREE.Box3().setFromObject(m); Debris.spawn(b, m.material.color, 3, { shape: 'chunk', life: 2.5, dir: normal, power: 0.8 }); m.visible = false; }
    Fx.sparks(point, 12, 0xffb347, { speed: 3, normal });
  },

  // 壊れた
  breakObject(obj, point, normal, cause) {
    if (!obj.alive) return;
    const demo = this.demo && this.state !== 'play';
    if (this.state === 'play') this._brkT = this._playT;   // 「何も壊れない時間」を測る(確認用)
    if (obj.car && obj.spec.part === 'body' && !obj.car.wrecked) { obj.hp = 1; this._wreck(obj.car); return; }   // ボディ HP 0 → 大破(残骸は残る)
    const M = obj.M, box = obj.box, size = obj.maxDim;
    World.destroy(obj);
    const color = obj.mat === 'glass' || (obj.mat === 'lamp' && obj.kind !== 'mirrorBall') ? 0xdff4ff : (obj.spec.color || obj.def && obj.def.color || 0xaaaaaa);
    const dbo = obj.spec.debris || (obj.def && obj.def.debris) || {};   // 部品ごとの破片の上書き(ミラーボール 40 など)
    const cnt = dbo.count || M.debris.count, n = Math.round(cnt[0] + Math.random() * (cnt[1] - cnt[0]));
    Debris.spawn(box, color, n, { shape: dbo.shape || M.debris.shape, size: dbo.size, life: M.debris.life, sparkle: !!M.sparkle || obj.kind === 'mirrorBall', gravity: M.debris.gravity, dir: normal, power: cause === 'explode' ? 1.6 : 1 });
    const c = obj.center;
    if (obj.mat === 'glass' || obj.mat === 'lamp') { Fx.sparks(c, obj.kind === 'mirrorBall' ? 40 : 10, 0xffffff, { speed: obj.kind === 'mirrorBall' ? 4 : 2, life: 0.4 }); Fx.ring(c, size > 1); }
    else if (obj.mat === 'bottle') { Fx.water(c, M.water || 6); }
    else if (obj.mat === 'metal') { Fx.sparks(c, M.sparks || 20, 0xffb347, { speed: 4 }); }
    else if (obj.mat === 'stone' || obj.mat === 'wall') { for (let i = 0; i < 3; i++) Fx.puff(c, 0.3 + size * 0.3, 0xbbbbbb, 1.0); }
    else if (obj.mat === 'soft') { Fx.sparks(c, 6, 0xffffff, { speed: 1, gravity: 0.2, life: 0.8 }); }
    if (obj.mat === 'lamp') { Debris.spawn(box, 0x9a9aa0, 4, { shape: 'chunk', life: 2.5 }); }
    if (obj.kind === 'tv' || obj.kind === 'neon') { Fx.sparks(c, 16, 0x9ad6ff, { speed: 3, life: 0.5 }); }   // 画面の青白い火花
    if (!demo) { Audio.play(obj.spec.breakSound || (obj.def && obj.def.breakSound) || M.sound, { size }); if (obj.sound) Audio.play(obj.sound, { size, note: obj.spec.note }); }   // 楽器は 壊れる音+その楽器の音
    if (obj.def && obj.def.crash && !demo) { Engine.shake(CONFIG.SHAKE_HUGE); Engine.hitStop(CONFIG.HITSTOP_BIG); if (Engine.slowMo(CONFIG.SLOWMO_SEC, CONFIG.SLOWMO_SCALE)) Audio.setSlow(true); }
    // 中の物が転がり出る(自販機のガラス → 缶)
    const rollers = World.rollOn && World.rollOn.get(obj.id);
    if (rollers) for (const r of rollers) { if (!r.alive || r.rolling || !r.group) continue; const g = r.group; g.position.y = 0; g.position.z += 0.35; g.rotation.z = Math.PI / 2; World.refreshBox(r); const rd = (r.roll && r.roll.dir) || [0, 0, -1]; Chain.roll(r, rd, ((r.roll && r.roll.speed) || 3) * (0.8 + Math.random() * 0.4), 0.06); }
    if (rollers && rollers.length && !demo) Audio.play('can', { vol: 1.2 });
    // 火花の飛び火(テレビ → 隣のテレビ・ピン → 隣のピン): 半径内の同じ kind に確率で、少し遅れて 1ダメージ
    if (obj.spark) {
      const sp = obj.spark; World.inRadius(c, sp.radius || 1.2, _list);
      let k = 0;
      for (const t of _list) { if (t === obj || !t.alive || t.falling || t.kind !== obj.kind || Math.random() > (sp.chance || 0.35)) continue; k++; const tt = t; Chain.timers.push({ t: (sp.delay || 0.25) * (1 + 0.3 * Math.random()), fn: () => { if (tt.alive && !tt.falling) { if (obj.kind === 'tv') Fx.sparks(tt.center, 10, 0x9ad6ff, { speed: 2, life: 0.3 }); this.applyHit(tt, tt.center, UP, 1, 'chain'); } } }); }
      if (k && !demo && obj.kind === 'tv') Audio.play('zap', { vol: 0.8 });
    }
    // 3人目の係: 花火・柱の崩れ・天窓のガラスの雨・車・シャンデリア
    if (obj.def && obj.def.firework) this._launch(obj, demo);
    const cr = obj.spec.crumble || (obj.def && obj.def.crumble);
    if (cr) this._crumble(obj, cr, demo);
    const rain = obj.spec.rain || (obj.def && obj.def.rain);
    if (rain) this._rain(obj, rain, demo);
    if (obj.carRef) { obj.carRef.spin = 0; obj.carRef.tilt.position.y = 0; for (const p of obj.carRef.parts) if (p.alive && p.group && p.group.parent === obj.carRef.tilt) World.refreshBox(p); }   // 回転台が壊れた: 止まって車が下りる
    if (obj.car && !obj.car.wrecked) this._carPart(obj);
    if (obj.kind === 'chandelier' && size > 2 && !demo) {
      Engine.shake(CONFIG.SHAKE_HUGE); Engine.hitStop(0.08); Fx.flash(0.45); Audio.play('chandelierCrash');
      for (let i = 0; i < 5; i++) Fx.puff(c, 0.9, 0xd9c9a0, 1.4);
      Fx.sparks(c, 60, 0xffe6a0, { speed: 5, up: 1.2, life: 0.6 });
      const b = Score.bonus('chandelier'); Engine.project(c, _scr); if (_scr.z < 1) UI.float(_scr.x, _scr.y - 40, '+' + b + ' シャンデリア!', 'gold');
    }
    if (demo) { Chain.release(obj, 'chain'); this._dropHolders(obj); this.updateLight(); return; }

    // 点・コンボ・字
    const chain = cause !== 'shot';
    if (this.auto && obj.countAs) { const k = (chain ? cause : 'shot') + ':' + obj.kind; (this._why || (this._why = {}))[k] = (this._why[k] || 0) + 1; }   // 確認用: 何で壊れたか
    const r = Score.onDestroy(obj, chain);
    Engine.project(c, _scr);
    if (chain) this._burstAdd(obj, r.pts, _scr);   // 巻きこみは 字を 1つにまとめる(0.35秒 続かなければ出す)
    else if (_scr.z < 1) UI.float(_scr.x, _scr.y - 10, '+' + r.pts, r.big ? 'big' : '');
    Audio.play('combo', { n: r.combo, piano: this.stage && this.stage.comboTone === 'piano' });
    if (r.comboBig && UI.comboBig(r.combo)) Audio.play('comboBig');
    if (r.big) { Engine.shake(CONFIG.SHAKE_BIG); Engine.hitStop(CONFIG.HITSTOP_BIG); }
    else if (obj.mat === 'wood' || obj.mat === 'metal' || obj.mat === 'stone') Engine.shake(CONFIG.SHAKE_BREAK);
    else if (obj.mat === 'lamp') Engine.shake(CONFIG.SHAKE_BIG);
    // 巻きこみ: 乗っていた物・積み荷
    const dropped = Chain.release(obj, 'chain') + this._dropHolders(obj);
    if (dropped > 0) Audio.play('fall', { vol: 0.6 });
    if (dropped >= 5 && Engine.slowMo(CONFIG.SLOWMO_SEC, CONFIG.SLOWMO_SCALE)) Audio.setSlow(true);
    // 壁
    if (obj.wall) { const w = World.wallCheck(obj); if (w) Chain.collapse(w, 'collapse'); }
    // 関係・光
    for (const l of World.checkLinks()) this.handleLink(l);
    this.updateLight();
    if (Score.ratio() >= 1 && this.state === 'play') this.onPerfect();
  },

  // ---------- 巻きこみの まとめ(見る係 ★★7・★★8) ----------
  //   0.35秒以内に続いた巻きこみを 1つの字「まきこみ ×5 +450」に。5つ以上になったら 仕掛けの名前を大きく+スロー(6秒に1回まで)
  _burstAdd(obj, pts, scr) {
    const b = this._burst || (this._burst = { n: 0, pts: 0, x: 0, y: 0, k: 0, t: 0, kind: '', shown: false });
    if (b.n === 0) { b.kind = obj.kind; b.shown = false; b.x = 0; b.y = 0; b.k = 0; }
    b.n++; b.pts += pts; b.t = 0.35;
    if (scr.z < 1) { b.x += scr.x; b.y += scr.y; b.k++; }
    if (b.n >= 5 && !b.shown && !this.perfect) {
      b.shown = true;
      const NAME = { tv: 'テレビ連鎖!', crate: 'なだれ!', cardboard: 'なだれ!', pin: 'ピン連鎖!', fireworkBox: '花火の連発!', shell: '花火の連発!', rocket: 'ロケット連発!',
        glassCup: 'タワー崩れ!', plate: 'ガシャーン!', cup: 'ガシャーン!', vase: 'ガシャーン!', glassPane: 'ガラスの雨!', phone: 'ガシャーン!', books: '棚が崩れた!', sculpture: '巻きこんだ!' };
      if (UI._bigT <= 0) UI.big(NAME[b.kind] || '大まきこみ!', '', 1.0);
      if (Engine.slowMo(0.4, 0.4)) Audio.setSlow(true);
    }
  },
  _burstStep(dt) {
    const b = this._burst; if (!b || b.n === 0) return;
    b.t -= dt; if (b.t > 0) return;
    const x = b.k ? b.x / b.k : Engine.w / 2, y = b.k ? b.y / b.k : Engine.h * 0.45;
    if (b.n === 1) UI.float(x, y - 10, '+' + b.pts + ' まきこみ!', 'chain');
    else UI.float(x, y - 20, 'まきこみ ×' + b.n + '  +' + b.pts.toLocaleString('ja-JP'), 'sum');
    b.n = 0; b.pts = 0;
  },

  // ---------- 花火(設計書 2-10・3 章 firework) ----------
  _launch(obj, demo) {
    const fw = obj.def.firework, c = obj.center.clone(), col = new THREE.Color(obj.spec.color || obj.def.color);
    if (fw === 'rocket') {   // ロケット: ジグザグに飛んで 小さく「パン」
      Fx.launch(c, { color: col, height: 2.4 + Math.random() * 2.2, time: 0.75, n: 26, speed: 2.2, life: 0.9, zig: true, drift: (Math.random() - 0.5) * 1.5, size: 0.05,
        onBurst: () => { if (!demo) Audio.play('pan'); } });
      return;
    }
    if (fw === 'shell' && obj.spec.big) {   // 尺玉: 2秒上がって 画面いっぱいの金の花火
      Fx.launch(c, { color: 0xffd166, height: 7.4 - c.y, time: 2.0, n: Fx.fwN, speed: 7.5, life: 2.4, gold: true, white: 0.25, big: true, size: 0.22,
        onBurst: (p) => {
          if (demo) return;
          Audio.play('shakudama'); Fx.skyFlash(0xffd166, 1.0); Fx.flash(0.55); Engine.shake(CONFIG.SHAKE_HUGE); Engine.hitStop(0.06);
          if (Engine.slowMo(CONFIG.SLOWMO_LONG, CONFIG.SLOWMO_SCALE, true)) Audio.setSlow(true);
          const b = Score.bonus('shakudama'); UI.big('尺玉!', 'gold', 1.4);
          Engine.project(p, _scr); UI.float(Engine.w / 2, Math.max(140 * Engine.s, Math.min(Engine.h * 0.4, _scr.y + 60)), '+' + b.toLocaleString('ja-JP'), 'gold');
          this._ignite(obj, c, { radius: 3.5, chance: 0.7 });
        } });
      return;
    }
    const box = fw === 'box', top = box ? 6.0 + Math.random() * 2.4 : 4.4 + Math.random() * 1.6;
    Fx.launch(c, { color: col, height: top - c.y, time: box ? 1.2 : 1.0, n: box ? 80 + (Math.random() * 70 | 0) : 45, speed: box ? 4.4 : 3.0, life: box ? 1.5 : 1.1,
      onBurst: () => { if (demo) return; Audio.play('fwOpen', { vol: box ? 1 : 0.6 }); if (box) Audio.play('crackle', { vol: 0.8 }); Fx.skyFlash(col, box ? 0.65 : 0.35); Engine.shake(box ? 0.25 : 0.12); this._ignite(obj, c); } });
  },
  // 花火の光で 近くの花火が誘発(確率・少しずつずらす)
  _ignite(obj, c, over) {
    const ig = over || obj.spec.ignite || obj.def.ignite; if (!ig) return;
    World.inRadius(c, ig.radius || 1.5, _list);
    let k = 0;
    for (const t of _list.slice()) {
      if (t === obj || t.mat !== 'firework' || !t.alive || t.falling || (t.spec.big && !over) || Math.random() > (ig.chance || 0.4)) continue;
      const tt = t; k++;
      Chain.timers.push({ t: 0.05 + 0.12 * k + Math.random() * 0.1, fn: () => { if (tt.alive && !tt.falling) { Fx.sparks(tt.center, 14, 0xffd166, { speed: 2, life: 0.3 }); this.applyHit(tt, tt.center, UP, 1, 'chain'); } } });
    }
  },
  // 石の柱が崩れて 近くを巻きこむ
  _crumble(obj, cr, demo) {
    const c = obj.center.clone();
    for (let i = 0; i < 4; i++) { _v.set(c.x + (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * obj.size[1] * 0.6, c.z + (Math.random() - 0.5) * 0.6); Fx.puff(_v, 0.8, 0xc8c0b0, 1.6); }
    _v.set(c.x, obj.baseY + obj.size[1] * 0.5, c.z);
    Debris.spawn(obj.box, obj.spec.color || obj.def.color, 10, { shape: 'chunk', size: 0.32, life: 2.6, power: 0.7 });
    if (demo) return;
    Audio.play('pillar'); Engine.shake(CONFIG.SHAKE_BIG);
    _v.set(c.x, 0.8, c.z);
    World.inRadius(_v, cr.radius, _list);
    let k = 0;
    for (const t of _list.slice()) {
      if (t === obj || !t.alive || t.falling) continue;
      const tt = t; k++;
      Chain.timers.push({ t: 0.12 + 0.06 * k, fn: () => { if (tt.alive && !tt.falling) { Fx.dust(tt.center, 6); this.applyHit(tt, tt.center, UP, cr.damage || 2, 'chain'); } } });
    }
  },
  // 天窓: ガラスが真下に降って、下の物に 2ダメージ
  _rain(obj, rain, demo) {
    const c = obj.center, r = rain.radius || 0.9;
    Debris.spawn(obj.box, 0xdff4ff, 16, { shape: 'shard', life: 2.2, sparkle: true, power: 0.3 });
    if (demo) return;
    const hits = [];
    for (const t of World.objects) {
      if (!t.alive || t.virtual || t.wrecked || !t.box || t === obj || t.box.max.y > c.y - 0.2) continue;
      const dx = Math.max(t.box.min.x - c.x, 0, c.x - t.box.max.x), dz = Math.max(t.box.min.z - c.z, 0, c.z - t.box.max.z);
      if (dx * dx + dz * dz <= r * r) hits.push(t);
    }
    Chain.timers.push({ t: rain.delay || 0.45, fn: () => { Audio.play('glassRain', { vol: 0.7 }); for (const t of hits) if (t.alive && !t.falling) { Fx.sparks(t.center, 10, 0xdff4ff, { speed: 2, life: 0.3 }); this.applyHit(t, t.center, UP, rain.damage || 2, 'chain'); } } });
  },
  // ---------- 車(設計書 3-1・2-9) ----------
  _carPart(obj) {
    const car = obj.car;
    if (obj.spec.part === 'tire' && obj.spec.corner) {   // タイヤが外れると その角だけ沈む
      const [sx, sz] = obj.spec.corner;
      car.tilt.rotation.z += sx * 0.035; car.tilt.rotation.x += sz * 0.03; car.tilt.position.y -= 0.04;
      for (const p of car.parts) if (p.alive && p.group && p.group.parent === car.tilt) World.refreshBox(p);
    }
    const gone = car.parts.filter((p) => !p.alive).length;
    if (gone / car.parts.length >= 0.8) this._wreck(car);
  },
  _wreck(car) {
    if (car.wrecked) return;
    const demo = this.demo && this.state !== 'play';
    car.wrecked = true; car.spin = 0; car.jumpT = 0.55;
    const c = car.root.position.clone(); c.y = 0.9;
    car.center.copy(c);
    World.destroy(car);
    if (!demo) {
      Score.onDestroy(car, false);
      const b = Score.bonus('wreck');
      const now = performance.now(), W2 = this._wreckF && now - this._wreckF.t < 400 ? this._wreckF : null;   // 2台いっしょなら 1つにまとめる
      if (W2) { W2.n++; W2.pts += b; W2.t = now; UI.float(W2.x, W2.y, '大破 ×' + W2.n + ' +' + W2.pts.toLocaleString('ja-JP'), 'gold'); }
      else { Engine.project(c, _scr); if (_scr.z < 1) { this._wreckF = { t: now, n: 1, pts: b, x: _scr.x, y: _scr.y - 50 }; UI.float(_scr.x, _scr.y - 50, '+' + b.toLocaleString('ja-JP') + ' 大破!', 'gold'); } }
      Audio.play('carWreck'); Engine.shake(CONFIG.SHAKE_HUGE); Engine.hitStop(CONFIG.HITSTOP_BIG); Fx.flash(0.3);
      if (Engine.slowMo(CONFIG.SLOWMO_SEC, CONFIG.SLOWMO_SCALE)) Audio.setSlow(true);
    }
    for (let i = 0; i < 10; i++) { const p = new THREE.Vector3(c.x + (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 0.6, c.z + (Math.random() - 0.5) * 1.6); Fx.puff(p, 1.0 + Math.random() * 0.4, 0xf2f2f2, 2.6); }
    Fx.sparks(c, 40, 0xffb347, { speed: 5, up: 1.2, life: 0.6 });
    const paint = car.spec.color || '#d0021b';
    for (const p of car.parts.slice()) {
      if (!p.alive) continue;
      const part = p.spec.part;
      if (part === 'glass') this.breakObject(p, p.center, UP, 'chain');
      else if (part === 'hood') { Debris.spawn(p.box, paint, 4, { shape: 'chunk', size: 0.35, power: 2.4, dir: UP, life: 2.6 }); this.breakObject(p, p.center, UP, 'chain'); }
      else if (part === 'tire') {   // タイヤが外れて 転がっていく
        Engine.scene.attach(p.group); p.group.rotation.order = 'YXZ'; p.group.rotation.set(0, Math.atan2(p.center.x - c.x, p.center.z - c.z), 0); p.group.position.y = 0;
        World.refreshBox(p);
        const dx = p.center.x - c.x, dz = p.center.z - c.z;
        Chain.roll(p, [dx, 0, dz], 2.5 + Math.random() * 1.5, 0.05);
      } else {   // ボディ・ドア・トランクは 残骸として残る(色が暗くなる)
        p.wrecked = true;
        const pm = Parts.carMaterial(paint); p.group.traverse((m) => { if (m.isMesh && m.material === pm) m.material = Parts.carMaterial(paint, 'wreck'); });
      }
    }
    for (const l of World.checkLinks()) this.handleLink(l);
    if (Score.ratio() >= 1 && this.state === 'play') this.onPerfect();
  },
  _carStep(car, dt) {
    let moved = false;
    if (car.spin && !car.wrecked && car.tt && car.tt.alive) { car.root.rotation.y += car.spin * dt; moved = true; }
    if (car.jumpT > 0) { car.jumpT = Math.max(0, car.jumpT - dt); const k = 1 - car.jumpT / 0.55; car.root.position.y = 0.3 * Math.sin(Math.PI * k); moved = true; if (car.jumpT === 0) { Audio.play('thud', { size: 3 }); Engine.shake(CONFIG.SHAKE_BIG); } }
    if (moved) for (const p of car.parts) if (p.alive && p.group && p.group.parent === car.tilt) World.refreshBox(p);
  },

  // 支え(needs)の全部が壊れた物を落とす(ピアノの脚 3本 → 胴)。返り値: 落とした数
  _dropHolders(obj) {
    if (!obj.holders) return 0;
    let n = 0;
    for (const h of obj.holders) {
      if (!h.alive || h.falling || !h.needsList.every((s) => !s.alive)) continue;
      h.hp = 1;
      if (Chain.drop(h, (h.def && h.def.dropDamage) || 10, (h.def && h.def.dropRadius) || 1.2, 'drop')) { n++; Audio.play('snap'); Audio.play('fall', { size: h.maxDim }); }
    }
    return n;
  },

  onLand(rec, breaks) {
    const o = rec.obj; if (!o.alive) return;
    const demo = this.demo && this.state !== 'play';
    if (!demo) { Audio.play('thud', { size: o.maxDim, vol: 0.8 }); Engine.shake(o.maxDim > 0.8 ? CONFIG.SHAKE_BIG : 0.25); }
    o.center.copy(o.group.position); o.center.y += o.size[1] / 2;
    if (breaks || o.mat === 'lamp') { this.breakObject(o, o.center, UP, rec.cause === 'drop' ? 'drop' : 'chain'); return; }
    // 金属・石は 2 ダメージ。残れば床に置かれる。転がる物(ボール)は 落ちた先で転がり出す
    World.refreshBox(o);
    this.applyHit(o, o.center, UP, o.mat === 'roll' ? 0 : CONFIG.FALL_BREAK_DAMAGE, 'chain');
    if (o.alive) World.setShadow(o, o.group.position.x, 0.006, o.group.position.z, 1);
  },
  onExplode(obj) {
    if (!obj.alive) return;
    const ex = obj.explode || { radius: 2.5, damage: 4 };
    const c = obj.center.clone();
    Fx.flash(0.6); Engine.shake(CONFIG.SHAKE_HUGE); Audio.play('boom');
    for (let i = 0; i < 8; i++) Fx.puff(c, 0.6, 0xdddddd, 1.4);
    Fx.sparks(c, 60, 0xffc060, { speed: 6, up: 1.5, life: 0.6 });
    this.breakObject(obj, c, UP, 'explode');
    Score.bonus('explode');
    World.inRadius(c, ex.radius, _list);
    let k = 0;
    for (const t of _list.slice()) {
      if (!t.alive || t.virtual) continue;
      if (t.mat === 'boom') { Chain.scheduleExplode(t, 0.2 * (++k)); continue; }
      _n.copy(t.center).sub(c).normalize(); if (_n.lengthSq() < 0.1) _n.copy(UP);
      this.applyHit(t, t.center, _n, ex.damage, 'chain');
    }
    Engine.slowMo(CONFIG.SLOWMO_SEC, CONFIG.SLOWMO_SCALE);
  },
  onCollapse(wall) {
    Audio.play('collapse'); Engine.shake(CONFIG.SHAKE_HUGE);
    Chain.release(wall, 'collapse');   // 壁に掛けた絵も落ちる
    if (!World.destroy(wall)) return;
    Score.onDestroy(wall, false);   // 壁も「壊した数」に入れる(1枚で 1つ)
    const b = Score.bonus('collapse');
    Engine.project(wall.center, _scr); if (_scr.z < 1) UI.float(_scr.x, _scr.y, '+' + b, 'gold');
    if (UI._bigT <= 0) UI.big(wall.spec.label || '壁が崩れた!', 'gold', 1.3);
    Audio.play('collapse', { vol: 1.2 }); Fx.flash(0.4);
    const sz = wall.size || [3, 3, 0.2], wide = sz[0] > sz[2];
    for (let i = 0; i < 14; i++) {   // 壁の幅いっぱいに 大きな土ぼこり
      _v.copy(wall.center); if (wide) _v.x += (Math.random() - 0.5) * sz[0]; else _v.z += (Math.random() - 0.5) * sz[2];
      _v.y = 0.3 + Math.random() * sz[1] * 0.7; Fx.puff(_v, 1.0 + Math.random() * 0.6, 0xcfc6b8, 1.8 + Math.random() * 0.8);
    }
    Engine.slowMo(CONFIG.SLOWMO_SEC, CONFIG.SLOWMO_SCALE);
    for (const l of World.checkLinks()) this.handleLink(l);
    if (Score.ratio() >= 1 && this.state === 'play') this.onPerfect();
  },
  handleLink(l) {
    if (l.do === 'strike') {   // 1レーンのピン 10本 全部倒れた
      const b = Score.bonus('strike');
      UI.big('ストライク!', 'gold', 1.5); Audio.play('strike'); Engine.shake(CONFIG.SHAKE_BIG);
      if (Engine.slowMo(CONFIG.SLOWMO_SEC, CONFIG.SLOWMO_SCALE)) Audio.setSlow(true);
      const grp = World.groups.get(l.of); if (grp && grp.length) { Engine.project(grp[0].center, _scr); if (_scr.z < 1) UI.float(_scr.x, _scr.y - 30, '+' + b, 'gold'); }
      for (let i = 0; i < 2; i++) { _v.set((Math.random() - 0.5) * 2, 1.5 + Math.random(), -8 - Math.random() * 3); Fx.sparks(_v, 30, 0xffd166, { speed: 3, gravity: 0.5, up: 1.2, life: 1.0 }); }
    } else if (l.do === 'reveal') {   // 壁・シャッターが崩れて 外の光が差しこむ(背景と光が変わる)
      const w = l.what || {};
      if (w.sky) Engine.hemi.color.set(w.sky); if (w.ground) Engine.hemi.groundColor.set(w.ground);
      if (w.power != null) Engine.hemiBase = w.power; if (w.sunColor) Engine.sun.color.set(w.sunColor); if (w.sunPower != null) Engine.sun.userData.base = w.sunPower;
      if (w.back) World.setBack(w.back); if (w.bg) Engine.scene.background.set(w.bg);
      this.updateLight(); Audio.play('wind'); Fx.flash(0.35);
    } else if (l.do === 'papers') {
      const w = l.what || {}; _v.fromArray(w.pos || [0, 1.5, -10]);
      const b = new THREE.Box3().setFromCenterAndSize(_v, new THREE.Vector3(5, 2, 1));
      Debris.spawn(b, 0xffffff, w.count || 20, { shape: 'shard', life: 3, gravity: 0.15, power: 1.2 });
      Audio.play('wind');
    } else if (l.do === 'ambient') {
      const w = l.what || {}; if (w.sky) Engine.hemi.color.set(w.sky); if (w.power != null) Engine.hemiBase = w.power; this.updateLight();
    }
  },
  // 照明が減るほど暗く。point light は follows の group の残りで
  updateLight() {
    const d = this.stage && this.stage.darken;
    if (d) { const r = World.aliveRatio(d.by); Engine.setDarkness(d.min + (1 - d.min) * r); }
    const br = this.stage && this.stage.brighten;   // 天窓を割るほど 光が差しこむ
    if (br) { const r = World.aliveRatio(br.by); Engine.setDarkness(1 + (br.max - 1) * (1 - r)); }
    for (let i = 1; i < 3; i++) { const p = Engine.points[i]; if (p.userData.follows) p.intensity = (p.userData.base || 0) * World.aliveRatio(p.userData.follows); }
  },

  // ---------- 毎コマ ----------
  update(dt) {
    const st = this.state;
    if (st === 'countdown') {
      this.countT -= dt;
      const t = this.countT;
      const label = t > 1.4 ? '3' : t > 0.7 ? '2' : t > 0 ? '1' : 'こわせ!';
      if (this._resumeFromPause) { if (t <= 0) { this._resumeFromPause = false; this.state = 'play'; Input.enabled = true; Input.clear(); UI.countdown(null); Audio.startBGM(CONFIG.BGM_VOL); } else UI.countdown(t > 1 ? '3' : t > 0.5 ? '2' : '1'); return; }
      if (label !== this._cdLabel) { this._cdLabel = label; UI.countdown(label); Audio.play(label === 'こわせ!' ? 'go' : 'count'); }
      if (t <= -0.6) { this._cdLabel = ''; this.beginPlay(); }
      return;
    }
    if (st === 'play') {
      this.timeLeft -= dt;
      Score.step(dt);
      const sec = Math.ceil(this.timeLeft);
      if (sec <= 10 && sec !== this.tickSec && sec > 0) { this.tickSec = sec; Audio.play('tick'); if (sec === 10) Audio.setBGMRate(1.1); }
      const fh = this.stage.finalHint;   // 残り5秒で尺玉が残っていたら「尺玉をねらえ!」
      if (fh && !this._finalHinted && this.timeLeft <= fh.at) { const o = World.byId.get(fh.id); if (o && o.alive) { this._finalHinted = true; UI.hint(fh.text, fh.at); Audio.play('comboBig'); } }
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.finish(); }
      if (Engine.slowT <= 0 && Audio.bgm) Audio.setSlow(false);
      this._playT += dt;
      const gap = this._playT - this._brkT;   // 何も壊れない時間(確認用)
      if (gap > this._gapMax) this._gapMax = gap;
      if (gap >= 1.5 && !this._gapIn) { this._gapIn = true; this._gap15++; } else if (gap < 1.5) this._gapIn = false;
      if (World.alive <= 0 && Score.ratio() < 1) { this._emT = (this._emT || 0) + dt; this._emMax = Math.max(this._emMax || 0, this._emT); if (this._emT >= 1.5 && !this._emIn) { this._emIn = true; this._em15 = (this._em15 || 0) + 1; } } else { this._emT = 0; this._emIn = false; }   // 空っぽの部屋の時間(確認用)
      this._waveT += dt;
      if (this._waveT >= 0.25) { this._waveT = 0; const w = World.nextWave(this._playT); if (w) this._spawnWave(w); else this._dropWaiting(); }
      this._enterStep(dt);
      this._chkT = (this._chkT || 0) + dt;
      if (this._chkT >= 1) { this._chkT = 0; Chain.fixStuck(World.objects); this._lastOnes(); }
    }
    if (st === 'play' || st === 'finish') this._burstStep(dt);
    if (st === 'finish') { this.finishT -= dt; if (this.finishT <= 0) this.showResult(); }
    if (st === 'play' || st === 'finish' || st === 'result' || this.demo) {
      Chain.step(dt);
      Debris.update(dt);
      this._lampAnim(dt); this._wobStep(dt);
      for (const o of World.spinners) if (o.alive && o.group && !o.falling) o.group.rotation.y += o.def.spin * dt;   // ミラーボールが回る
      for (const car of World.cars) this._carStep(car, dt);
      if (st === 'play') for (const rec of Chain.rolling) if (rec.sndT <= 0) { rec.sndT = 0.3; Audio.play('rollLoop', { vol: Math.min(1, Math.hypot(rec.vx, rec.vz) / 6), size: rec.obj.maxDim }); }   // 転がっている間「ゴロゴロ」
    }
    // 自動で撃つ(確認用・1秒 6発・生きている物をランダムに)
    if (this.auto && st === 'play') {
      this.autoT += dt;
      const rate = parseFloat(hashValue('rate')) || CONFIG.AUTO_SHOTS_PER_SEC;   // #rate=2.5 で人の速さ
      while (this.autoT >= 1 / rate) {
        this.autoT -= 1 / rate;
        // 画面に映っている所だけを ねらう(人は 映っていない所は撃てない。半分はみ出た物は 映っている側を撃つ。6回まで選び直す)
        //   #focus: 人のように、ひびが入った物を 壊れるまで続けて撃つ(85%)
        const keep = HASH.has('focus') && this._autoO && this._autoO.alive && !this._autoO.falling && Math.random() < 0.85 ? this._autoO : null;
        for (let k = 0; k < 6; k++) {
          const o = (k === 0 && keep) || World.randomAlive(); if (!o) break;
          const p = this._visiblePoint(o);
          if (p) { this._autoO = o; this.shoot(p[0] + (Math.random() - 0.5) * 6, p[1] + (Math.random() - 0.5) * 6); break; }
        }
      }
    }
    // タイトルのデモ: 2秒に1発ずつ(点は数えない)
    if (this.demo && (st === 'title' || st === 'select')) {
      this.demoT += dt;
      if (this.demoT >= 2) { this.demoT = 0; const o = World.randomAlive(); if (o) { Engine.project(o.center, _scr); if (_scr.z < 1) this.shoot(_scr.x, _scr.y); } }
    }
  },
  // おかわり: 隠しておいた物を 上から降らせる(着いたら撃てる)
  _spawnWave(w) {
    if (!this._waveShown) { this._waveShown = true; if (UI._bigT <= 0) UI.big(w.label, 'gold', 1.1); Audio.play('comboBig'); }   // 大きな字と音は 最初の1回だけ(何度も出ると 物を隠す)
    this._waitCell = (this._waitCell || []).concat(w.list);
    this._dropWaiting();
  },
  // ます目が空いている物から降らせる(前の おかわりが まだ残っている ます目は 待つ)
  _dropWaiting() {
    const L = this._waitCell; if (!L || !L.length) return;
    const busy = new Map();   // ます目 → そこにいる おかわりの代(同じ代の山は いっしょに降りてよい)
    for (const o of World.objects) if (o.cell && o.alive) busy.set(o.cell, o.wave);
    for (const e of this._entering) busy.set(e.o.cell, e.o.wave);
    const keep = [];
    for (const o of L) {
      if (!o.group) { o.pending = false; continue; }
      if (busy.has(o.cell) && busy.get(o.cell) !== o.wave) { keep.push(o); continue; }
      busy.set(o.cell, o.wave);
      const y1 = o.group.position.y, y0 = y1 + 2.6 + Math.random() * 1.2;
      o.group.position.y = y0; o.group.visible = true;
      const d = (o.stackI || 0) * 0.12 + Math.random() * 0.15;   // 山は 下から順に積もる
      this._entering.push({ o, y0, y1, t: 0, d });
      if (!o.stackI) { _v.set(o.group.position.x, y1 + 0.3, o.group.position.z); Fx.ring(_v, false); }   // 降りる所に 小さな光の輪
    }
    this._waitCell = keep;
  },
  _enterStep(dt) {
    const L = this._entering; if (!L || !L.length) return;
    let landed = 0;
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i]; e.t += dt;
      if (e.t < e.d) continue;
      const p = Math.min(1, (e.t - e.d) / 0.4);
      e.o.group.position.y = e.y0 + (e.y1 - e.y0) * p * p;
      if (p < 1) continue;
      const o = e.o; L.splice(i, 1);
      o.pending = false; o.alive = true; if (o.countAs) World.alive += o.countAs;
      World.refreshBox(o);
      if (o.stackI && !World.objects.some((p) => p.stack === o.stack && p.stackI === o.stackI - 1 && p.alive)) Chain.drop(o, 1, o.radius * 0.8, 'collapse');
      if (o.shadowIdx != null) World.setShadow(o, o.group.position.x, o.group.position.y + 0.006, o.group.position.z, 1);
      if (o.maxDim >= 0.3 && landed++ < 6) Fx.dust(o.center, 4);
    }
    if (landed) { Audio.play('thud', { size: 1, vol: 0.6 }); Engine.shake(0.15); }
  },
  // 物の箱のうち 画面に映っている所の まん中(映っていなければ null)。自動プレイと確認用
  _visiblePoint(o) {
    if (!o.box) { Engine.project(o.center, _scr); return _scr.z < 1 && _scr.x > 4 && _scr.x < Engine.w - 4 && _scr.y > 70 * Engine.s && _scr.y < Engine.h - 4 ? [_scr.x, _scr.y] : null; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const b = o.box;
    for (let i = 0; i < 8; i++) {
      _v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
      Engine.project(_v, _scr); if (_scr.z >= 1) continue;
      x0 = Math.min(x0, _scr.x); x1 = Math.max(x1, _scr.x); y0 = Math.min(y0, _scr.y); y1 = Math.max(y1, _scr.y);
    }
    x0 = Math.max(x0, 6); x1 = Math.min(x1, Engine.w - 6); y0 = Math.max(y0, 72 * Engine.s); y1 = Math.min(y1, Engine.h - 6);
    if (x1 - x0 < 0.5 || y1 - y0 < 0.5) return null;
    return [(x0 + x1) / 2, (y0 + y1) / 2];
  },
  // 残りが 1〜2個: その物に輪の目印を出す(どこにあるか分かるように)。画面に映らない物は 3秒で自動で壊す(99% で止まらない保険)
  _lastOnes() {
    if (this.state !== 'play' || Score.ratio() >= 1) return;
    const left = World.objects.filter((o) => o.alive && o.countAs && !o.wrecked);
    if (!left.length || left.length > 2) return;
    for (const o of left) {
      if (o.falling || o.rolling) continue;
      Engine.project(o.center, _scr);
      const on = _scr.z < 1 && _scr.x > 0 && _scr.x < Engine.w && _scr.y > 80 * Engine.s && _scr.y < Engine.h;
      if (on) { o._offT = 0; Fx.ring(o.center, true); continue; }
      o._offT = (o._offT || 0) + 1;
      if (o._offT < 3) continue;
      if (o.kind === 'car') this._wreck(o);
      else if (o.blocks) Chain.collapse(o, 'collapse');
      else this.breakObject(o, o.center, UP, 'chain');
    }
  },
  _lampAnim(dt) {
    for (const o of this.lamps) {
      if (!o.alive || !o.group || !o.swing) continue;
      o.swingT += dt; o.swing = Math.max(0, o.swing - dt * 0.5);
      o.group.rotation.z = Math.sin(o.swingT * 9) * 0.12 * o.swing;
      const tube = o.group.children.find((m) => m.userData.tag === 'tube' || m.userData.tag === 'bulb');
      if (tube) tube.visible = Math.random() > 0.3 * o.swing;
      if (o.swing <= 0 && tube) tube.visible = true;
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
      while (this.acc >= CONFIG.DT && steps < 4) { this.update(CONFIG.DT); this.acc -= CONFIG.DT; steps++; }
      if (steps === 4) this.acc = 0;
      UI.update(realDt, this.state === 'pause');
      Fx.update(dt, realDt);
      Engine.updateCamera(realDt);
      Gun.update(realDt, Engine.points[0]);
      if (this.state === 'play' || this.state === 'countdown') UI.hud(Score.score, this.timeLeft, Score.ratio(), Score.combo, Score.comboLeft(), realDt);
      if (Engine.shouldRender(realDt)) Engine.render();
      const ms = performance.now() - t0;
      if (this.state === 'play') { const q = Engine.measure(ms, realDt); if (q) this._applyQuality(); }
      this._frameMs = this._frameMs * 0.9 + ms * 0.1;
      Engine.fps = Engine.fps * 0.95 + (1 / Math.max(0.001, realDt)) * 0.05;
      const S = window.__stats;
      S.fps = Math.round(Engine.fps); S.ms = +this._frameMs.toFixed(2); S.objects = World.objects.length; S.alive = World.alive; S.destroyed = World.destroyedCount;
      S.score = Score.score; S.debris = Debris.count; S.drawCalls = Engine.renderer.info.render.calls; S.state = this.state; S.quality = Engine.quality; S.timeLeft = +this.timeLeft.toFixed(1);
    } catch (e) { console.error(e); }
  },
};

Game.init().catch((e) => { console.error(e); Fallback.show(String(e)); });
