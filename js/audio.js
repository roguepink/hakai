// 音係(設計書 5 章): AudioContext(最初のタップで作る)・コンプレッサー・play(name)・同時発音とまとめ音・BGM のループと duck。
import { CONFIG } from './config.js';
import { SFX, makeKit, makeNoise } from './audio-sfx.js';
import { renderBGM } from './audio-bgm.js';
import { Records } from './records.js';

const UI_SND = new Set(['ui', 'tick', 'count', 'go', 'star', 'perfect', 'result', 'finish', 'comboBig']);   // スローでも 低くしない合図

export const Audio = {
  ctx: null, master: null, comp: null, limiter: null, sfxBus: null, fxBus: null, slowLP: null, hook: null, onSlow: null, _slowTimer: 0, bgmBus: null, noise: null,
  muted: false, _ends: [], _shots: [], _win: {}, _cut: {}, _lastT: {}, _lastShot: -9, _slow: false,
  bgm: null, bgmBuf: null, bgmDef: null, bgmGain: null, bgmRate: 1, _duckT: -9, _resumeFails: 0,
  state: 'title',

  init() { this.muted = !Records.sound(); 
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend().catch(() => {}); else this.unlock();
    });
  },

  // 最初のタップで呼ぶ(iPhone)。すでにあれば resume
  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') {
        this.ctx.resume().then(() => { this._resumeFails = 0; }).catch(() => { if (++this._resumeFails >= 3) this._rebuild(); });
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const c = new AC({ latencyHint: 'interactive' });
      this.ctx = c;
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9; this.master.connect(c.destination);
      // 最後に 割れ止め(リミッター)。たくさん同時に壊れても 音が割れない
      this.limiter = c.createDynamicsCompressor(); this.limiter.threshold.value = -3; this.limiter.knee.value = 0; this.limiter.ratio.value = 20; this.limiter.attack.value = 0.001; this.limiter.release.value = 0.1; this.limiter.connect(this.master);
      this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -14; this.comp.ratio.value = 4; this.comp.attack.value = 0.003; this.comp.release.value = 0.15; this.comp.connect(this.limiter);
      this.sfxBus = c.createGain(); this.sfxBus.gain.value = CONFIG.SFX_VOL; this.sfxBus.connect(this.comp);
      // 壊れる音の入口(v2/sound.js)。スローの間は ここで こもらせる(合図の音は sfxBus に直接なので こもらない)
      this.slowLP = c.createBiquadFilter(); this.slowLP.type = 'lowpass'; this.slowLP.frequency.value = 20000; this.slowLP.Q.value = 0.9; this.slowLP.connect(this.sfxBus);
      this.fxBus = c.createGain(); this.fxBus.gain.value = 1; this.fxBus.connect(this.slowLP);
      this.bgmBus = c.createGain(); this.bgmBus.gain.value = CONFIG.BGM_VOL; this.bgmBus.connect(this.comp);
      this.noise = makeNoise(c);
      if (c.state === 'suspended') c.resume().catch(() => {});
      if (this.bgmBuf) this._startBuffer();
    } catch (e) { console.warn('音を始められなかった', e); this.ctx = null; }
  },
  _rebuild() { try { if (this.ctx) this.ctx.close().catch(() => {}); } catch (e) {} this.ctx = null; this.bgm = null; this._resumeFails = 0; this.unlock(); },

  setMuted(m) { this.muted = !!m; Records.setSound(!m); if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02); },

  // 効果音。opt: { pitch, vol, size(m・大きい物ほど低い), n(コンボ数), long }
  play(name, opt) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    if (this.hook) { try { if (this.hook(name, opt)) return; } catch (e) {} }   // 本物の音(v2/sound.js)に 置きかえ/重ね
    const def = SFX[name];
    if (!def) return;
    opt = Object.assign({}, opt || {});
    const now = this.ctx.currentTime;
    let pitch = opt.pitch || 1;
    if (opt.size) pitch *= Math.min(1.6, Math.max(0.6, Math.pow(0.6 / opt.size, 0.3)));
    pitch *= 1 + (Math.random() - 0.5) * 0.12;      // ±6% ゆらす
    if (this._slow && !UI_SND.has(name)) pitch *= 0.7;   // スロー中は効果音も低く(設計書 4章)
    if (def.minGap) { const lt = this._lastT[name] || -9; if (now - lt < def.minGap) return; this._lastT[name] = now; }
    opt.pitch = pitch; opt.vol = opt.vol || 1;
    // 銃声は専用プール 4
    if (name === 'shot') {
      if (now - this._lastShot < 0.2) opt.vol *= 0.7;   // 続けて撃つときは 2発目から小さく
      this._lastShot = now;
      this._shots = this._shots.filter((g) => g.end > now);
      if (this._shots.length >= CONFIG.SHOT_VOICES) { const old = this._shots.shift(); try { old.g.gain.cancelScheduledValues(now); old.g.gain.setTargetAtTime(0, now, 0.004); } catch (e) {} }
    } else {
      // まとめ音: 同じ 100ms に max を超えたら、1つの大きい音にする
      const w = this._win[name] || (this._win[name] = { t: -9, n: 0, merged: false });
      if (now - w.t < CONFIG.MERGE_WINDOW) {
        w.n++;
        if (w.n > def.max) {
          if (def.merge && !w.merged) { w.merged = true; opt.vol *= 1.5; opt.long = 1.5; }
          else return;
        }
      } else { w.t = now; w.n = 1; w.merged = false; }
      // 全体で 16 声
      this._ends = this._ends.filter((e) => e > now);
      if (this._ends.length >= CONFIG.VOICES_MAX && !def.cut) return;
      // 新しいのが前を切る(コンボ音)
      if (def.cut && this._cut[name]) { try { this._cut[name].gain.cancelScheduledValues(now); this._cut[name].gain.setTargetAtTime(0, now, 0.005); } catch (e) {} }
    }
    const g = this.ctx.createGain(); g.gain.value = 1; g.connect(this.sfxBus);
    const K = makeKit(this.ctx, g, this.noise);
    try { def.build(K, now, opt); } catch (e) { console.warn('音 ' + name, e); }
    const end = now + def.len * (opt.long || 1);
    if (name === 'shot') this._shots.push({ g, end }); else { this._ends.push(end); if (def.cut) this._cut[name] = g; }
    // 壊れる音で BGM を duck(1秒に 1回まで)
    if (this.bgmGain && def.merge && now - this._duckT > 1) { this._duckT = now; const bg = this.bgmGain.gain; bg.cancelScheduledValues(now); bg.setValueAtTime(CONFIG.BGM_DUCK, now); bg.linearRampToValueAtTime(1, now + CONFIG.DUCK_SEC); }
    if (end - now > 0.3) setTimeout(() => { try { g.disconnect(); } catch (e) {} }, (end - now) * 1000 + 100);
  },

  // ---------- BGM ----------
  // ステージの読みこみ中に作る(音の装置がまだなくても作れる)
  async prepareBGM(def, noPad) {
    this.bgmDef = def;
    this.bgmBuf = await renderBGM(def, { noPad: noPad });
  },
  startBGM(vol) { this.setSlow(false); this._bgmVol = vol != null ? vol : CONFIG.BGM_VOL; if (this.ctx && this.bgmBuf) this._startBuffer(); },
  _startBuffer() {
    this.stopBGM(0);
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.bgmBuf; s.loop = true; s.loopStart = 0; s.loopEnd = this.bgmBuf.loopLen || this.bgmBuf.duration;
    const g = c.createGain(); g.gain.value = 1;
    s.connect(g).connect(this.bgmBus); s.playbackRate.value = this.bgmRate; s.start();
    this.bgm = s; this.bgmGain = g;
    this.bgmBus.gain.setTargetAtTime(this._bgmVol != null ? this._bgmVol : CONFIG.BGM_VOL, c.currentTime, 0.1);
  },
  stopBGM(fade) {
    if (!this.bgm) return;
    const s = this.bgm, c = this.ctx; this.bgm = null; this.bgmGain = null;
    try { this.bgmBus.gain.setTargetAtTime(0.0001, c.currentTime, Math.max(0.01, (fade || 0.3) / 3)); s.stop(c.currentTime + (fade || 0.3) + 0.05); } catch (e) {}
  },
  setBGMRate(r) { this.bgmRate = r; if (this.bgm) this.bgm.playbackRate.setTargetAtTime(r, this.ctx.currentTime, 0.2); },
  setBGMVolume(v) { this._bgmVol = v; if (this.ctx && this.bgm) this.bgmBus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.2); },
  // スロー中は音も低く
  //   入る: こもった音+「ブーン」/ 戻る: 明るく+「シュッ」。戻し忘れても 1.6秒で 自動で戻す
  //   (時間切れ直前のスローが 戻らず、次のステージも 音・BGM が 低いままになることがあった 12-27)
  setSlow(on) {
    on = !!on; const was = this._slow; this._slow = on;
    clearTimeout(this._slowTimer);
    if (on) this._slowTimer = setTimeout(() => { if (this._slow) this.setSlow(false); }, 1600);
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (this.bgm) this.bgm.playbackRate.setTargetAtTime(on ? this.bgmRate * 0.6 : this.bgmRate, t, 0.05);
    if (this.slowLP) { const f = this.slowLP.frequency; f.cancelScheduledValues(t); f.setValueAtTime(f.value, t); f.setTargetAtTime(on ? 1300 : 20000, on ? t + 0.15 : t, on ? 0.04 : 0.12); }   // 入るときは 0.15秒 待ってから こもる(崩れの「ドーン」の頭は 明るく)
    if (was !== on && this.onSlow) { try { this.onSlow(on); } catch (e) {} }
  },
};
