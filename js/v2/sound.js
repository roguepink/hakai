// 音(v2): イレブンラボで作った本物らしい音(assets/sfx/*.mp3)を WebAudio で鳴らす。
//   ・1つの音に 2〜3種類 → ランダムに選び、高さ・大きさも少しずつ変える
//   ・部屋の響き(リバーブ): 作った残響を足す。遠い所ほど 小さく・こもって・響きが多い(距離感)
//   ・画面の左右で 少し左右に振る
//   ・ファイルがない/読めない音は 前からの合成の音(audio-sfx.js)で代わりに鳴らす
import { Audio } from '../audio.js';

const LIST = { barrel_burst: 2, karaoke_die: 1, room_collapse: 2, wall_burst: 2, safe_clang: 3, server_spark: 2, car_panel: 3, car_glass: 2, tire_bounce: 1, glass_fine: 3, aquarium: 1, shot: 3, glass_big: 3, glass_small: 2, shards: 2, wood: 3, metal: 3, concrete: 5, crumble: 4, heavy_land: 3, debris: 3, zap: 2, plastic: 2, ceiling_fall: 2, pillar_crack: 2, rubble_trickle: 2, paper: 1, soft: 1, electric_big: 1,
  car_crush: 2, car_alarm: 1, bottle_break: 3, ceramic_break: 2, marble_crack: 2, tv_break: 2, chandelier: 2, neon: 1, pins: 2, piano: 1, drums: 1, rack_fall: 1, barrel: 2, gold_clang: 1, speaker_blow: 1 };
const SYNTH = { shot: 'shot', glass_big: 'glass', glass_small: 'bottle', shards: 'glass', wood: 'wood', metal: 'metal', concrete: 'stone', crumble: 'collapse', heavy_land: 'thud', debris: 'stone', zap: 'zap', plastic: 'crack', paper: 'soft', soft: 'soft', car_crush: 'metal', bottle_break: 'bottle', ceramic_break: 'bottle', marble_crack: 'stone', tv_break: 'zap', chandelier: 'glass', neon: 'zap', pins: 'wood', piano: 'wood', drums: 'metal', rack_fall: 'collapse', barrel: 'metal', gold_clang: 'metal', speaker_blow: 'thud' };
const MAXV = { shot: 4, crumble: 2, ceiling_fall: 2, rubble_trickle: 1, heavy_land: 3, debris: 3, shards: 3 };

export const Sound = {
  raw: {}, buf: {}, ready: false, _rev: null, _wet: null, _dry: null, _act: [], _lastT: {},

  // 読みこみ(ファイルを取るだけ。音の装置ができたら 音に直す)
  async preload() {
    const jobs = [];
    for (const [name, n] of Object.entries(LIST)) for (let v = 1; v <= n; v++) {
      jobs.push(fetch(`assets/sfx/${name}_${v}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((ab) => { if (ab) (this.raw[name] || (this.raw[name] = [])).push(ab); }).catch(() => {}));
    }
    await Promise.all(jobs);
  },
  // 最初のタップのあと(Audio.ctx ができたら)
  async decode() {
    const c = Audio.ctx; if (!c || this.ready || this._decoding) return;
    this._decoding = true;
    // 部屋の響き: 1.6秒の残響(初めは明るく、だんだんこもる)
    const len = Math.floor(c.sampleRate * 1.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; const a = 0.9 - t * 0.85; lp = lp * a + (Math.random() * 2 - 1) * (1 - a); d[i] = lp * Math.pow(1 - t, 2.6) * (i < c.sampleRate * 0.012 ? i / (c.sampleRate * 0.012) : 1); } }
    this._rev = c.createConvolver(); this._rev.buffer = ir;
    this._wet = c.createGain(); this._wet.gain.value = 0.55;
    this._rev.connect(this._wet).connect(Audio.sfxBus);
    for (const [name, list] of Object.entries(this.raw)) {
      this.buf[name] = [];
      for (const ab of list) { try { this.buf[name].push(await c.decodeAudioData(ab.slice(0))); } catch (e) { console.warn('音が読めない', name); } }
    }
    this.ready = true; this._decoding = false;
  },

  // 鳴らす。opt { vol, pitch, dist(m), pan(-1〜1), minGap(秒) }
  play(name, opt) {
    opt = opt || {};
    const c = Audio.ctx;
    if (!c || Audio.muted || c.state !== 'running') return;
    if (!this.ready) this.decode();
    const list = this.buf[name];
    if (!list || !list.length) { const s = SYNTH[name]; if (s) Audio.play(s, { vol: opt.vol, size: opt.size }); return; }
    const now = c.currentTime;
    const gap = opt.minGap != null ? opt.minGap : 0.03;
    if (now - (this._lastT[name] || -9) < gap) return;
    this._lastT[name] = now;
    // 同じ音が多すぎるときは いちばん古いのを止める
    this._act = this._act.filter((a) => a.end > now);
    const same = this._act.filter((a) => a.name === name);
    if (same.length >= (MAXV[name] || 4)) { const o = same[0]; try { o.g.gain.setTargetAtTime(0, now, 0.03); o.s.stop(now + 0.15); } catch (e) {} o.end = 0; }
    if (this._act.length >= 22) return;
    const b = list[(Math.random() * list.length) | 0];
    const s = c.createBufferSource(); s.buffer = b;
    let pitch = (opt.pitch || 1) * (1 + (Math.random() - 0.5) * 0.14);
    if (Audio._slow) pitch *= 0.72;
    s.playbackRate.value = pitch;
    const dist = Math.max(0, opt.dist || 0);
    const g = c.createGain(); g.gain.value = (opt.vol != null ? opt.vol : 1) * (0.92 + Math.random() * 0.16) / (1 + dist * 0.09);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(1800, 18000 * Math.exp(-dist * 0.08)); lp.Q.value = 0.5;
    let out = lp;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, opt.pan || 0)); lp.connect(p); out = p; }
    s.connect(lp); out.connect(g); g.connect(Audio.sfxBus);
    if (this._rev) { const w = c.createGain(); w.gain.value = Math.min(0.75, 0.18 + dist * 0.035); g.connect(w).connect(this._rev); }
    s.start(now);
    const end = now + b.duration / pitch + 0.05;
    this._act.push({ name, s, g, end });
    s.onended = () => { try { g.disconnect(); } catch (e) {} };
    // 大きい音で BGM を少し下げる
    if ((name === 'crumble' || name === 'glass_big') && Audio.bgmGain) { const bg = Audio.bgmGain.gain; bg.cancelScheduledValues(now); bg.setValueAtTime(0.45, now); bg.linearRampToValueAtTime(1, now + 0.8); }
  },
};
