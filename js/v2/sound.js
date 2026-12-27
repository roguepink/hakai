// 音(v2): イレブンラボで作った本物らしい音(assets/sfx/*.mp3)を WebAudio で鳴らす。
//   ・1つの音に 2〜3種類 → ランダムに選び(同じのが続かない)、高さ・大きさも少しずつ変える
//   ・同じ名前の種類どうしの大きさを 読みこみ時に そろえる(1つだけ小さい、をなくす)
//   ・GAIN: 物の大きさの序列(小さい物 < ふつう < 大物 < 部屋ごと)
//   ・LAYERS: 重ねる音(撃つ=低い「ドン」+薬きょう、当たる=「バスッ」、壁がはじける=爆発+地ひびき …)
//   ・大当たり(一度にたくさん壊れた)は自動で 重い当たり音+低音を足す
//   ・連続で当てると 合図の音が 1段ずつ高くなる(コンボ)
//   ・スローの間は こもった音 + 「ブーン」、戻るとき「シュッ」
//   ・部屋の響き(リバーブ)・遠い所ほど 小さく/こもる・画面の左右で 左右に振る
//   ・同時に たくさん鳴るときは 1つずつを 自動で小さく(割れない)
//   ・ファイルがない/読めない音は 前からの合成の音(audio-sfx.js)で代わりに。名前が無い音は 何もしない(エラーにしない)
import { Audio } from '../audio.js';

const LIST = { barrel_burst: 2, karaoke_die: 1, room_collapse: 2, wall_burst: 2, safe_clang: 3, server_spark: 2, car_panel: 3, car_glass: 2, tire_bounce: 1, glass_fine: 3, aquarium: 1, shot: 3, glass_big: 3, glass_small: 2, shards: 2, wood: 3, metal: 3, concrete: 5, crumble: 4, heavy_land: 3, debris: 3, zap: 2, plastic: 2, ceiling_fall: 2, pillar_crack: 2, rubble_trickle: 2, paper: 1, soft: 1, electric_big: 1,
  car_crush: 2, car_alarm: 1, bottle_break: 3, ceramic_break: 2, marble_crack: 2, tv_break: 2, chandelier: 2, neon: 1, pins: 2, piano: 1, drums: 1, rack_fall: 1, barrel: 2, gold_clang: 1, speaker_blow: 1,
  // 2026-12-27 爽快感
  shot_heavy: 3, impact: 3, impact_big: 3, explosion: 2, rumble: 2, glass_rain: 2, mega_collapse: 2, metal_crush: 2, slow_in: 2, slow_out: 2, combo_chime: 2, clear_sting: 2, target_down: 2, debris_big: 2, casing: 3 };
const SYNTH = { shot: 'shot', glass_big: 'glass', glass_small: 'bottle', shards: 'glass', wood: 'wood', metal: 'metal', concrete: 'stone', crumble: 'collapse', heavy_land: 'thud', debris: 'stone', zap: 'zap', plastic: 'crack', paper: 'soft', soft: 'soft', car_crush: 'metal', bottle_break: 'bottle', ceramic_break: 'bottle', marble_crack: 'stone', tv_break: 'zap', chandelier: 'glass', neon: 'zap', pins: 'wood', piano: 'wood', drums: 'metal', rack_fall: 'collapse', barrel: 'metal', gold_clang: 'metal', speaker_blow: 'thud',
  impact: 'thud', impact_big: 'boom', explosion: 'boom', rumble: 'boom', glass_rain: 'glassRain', mega_collapse: 'collapse', metal_crush: 'metal', debris_big: 'collapse', target_down: 'boom', combo_chime: 'star' };
// 別の名前で鳴らす(撃つ音は 重い新しい音。無ければ 前の音)
const ALIAS = { shot: ['shot_heavy', 'shot'] };
// 同じ名前が 同時に鳴ってよい数
const MAXV = { shot: 4, shot_heavy: 4, crumble: 2, ceiling_fall: 2, rubble_trickle: 1, heavy_land: 3, debris: 3, shards: 3,
  impact: 3, impact_big: 2, explosion: 1, mega_collapse: 1, rumble: 1, glass_rain: 1, metal_crush: 2, slow_in: 1, slow_out: 1, combo_chime: 2, casing: 2, debris_big: 1, target_down: 1, clear_sting: 1 };
// 大きさの序列(種類どうしを そろえたあとに かける。1 = そのまま)
//   ふだん一番鳴る コンクリ・木・プラ・大理石の当たる音が 小さすぎた(12-27 測定: 金属より 8dB 小さい)→ 上げる
const GAIN = { shot_heavy: 0.42, concrete: 1.45, wood: 1.7, plastic: 1.45, marble_crack: 1.6, pillar_crack: 1.35, paper: 1.1, gold_clang: 1.3, metal: 0.8, safe_clang: 0.85, barrel: 0.75,
  impact: 0.55, impact_big: 0.6, explosion: 0.65, mega_collapse: 0.85, rumble: 0.9, glass_rain: 0.8, metal_crush: 0.6, debris_big: 0.7, casing: 0.6, slow_in: 0.55, slow_out: 0.45, combo_chime: 0.5, clear_sting: 0.9, target_down: 0.6 };
// 高さのゆれ幅(大物は ゆらしすぎると 軽くなる)
const PVAR = { room_collapse: 0.05, mega_collapse: 0.05, explosion: 0.06, rumble: 0.05, wall_burst: 0.06, crumble: 0.06, clear_sting: 0, combo_chime: 0, slow_in: 0.03, slow_out: 0.03 };
// 壊れる音(撃って当たった音)。これが鳴ると「バスッ」を重ね、コンボを数える
const HIT = new Set(['concrete', 'wood', 'metal', 'plastic', 'soft', 'paper', 'debris', 'glass_big', 'glass_small', 'tv_break', 'zap', 'marble_crack', 'gold_clang', 'car_crush', 'ceramic_break', 'bottle_break', 'neon']);
// 重ねる音。s: 名前(@kick/@sub は合成の低音), vol, delay(秒 or [最小,最大]), prob(鳴る確率), gap(この重ねの最小間隔)
const LAYERS = {
  shot: [{ s: '@kick', vol: 0.55 }, { s: 'casing', vol: 0.9, delay: [0.3, 0.5], prob: 0.4, gap: 0.25 }],
  wall_burst: [{ s: 'explosion', vol: 0.9 }, { s: '@sub', vol: 1 }, { s: 'debris_big', vol: 0.7, delay: 0.35 }],
  room_collapse: [{ s: 'mega_collapse', vol: 0.95 }, { s: '@sub', vol: 1.1 }, { s: 'rumble', vol: 0.9, delay: 0.2 }],
  crumble: [{ s: 'rumble', vol: 0.65, gap: 1.2 }, { s: '@sub', vol: 0.7, gap: 0.5 }],
  ceiling_fall: [{ s: 'debris_big', vol: 0.6, delay: 0.3, gap: 1.0 }],
  pillar_crack: [{ s: 'impact_big', vol: 0.7, gap: 0.2 }],
  heavy_land: [{ s: '@thump', vol: 0.5, gap: 0.12 }],
  car_crush: [{ s: 'metal_crush', vol: 0.5, gap: 0.45 }], car_panel: [{ s: 'metal_crush', vol: 0.55, gap: 0.45 }], safe_clang: [{ s: 'metal_crush', vol: 0.4, gap: 0.5 }], rack_fall: [{ s: 'metal_crush', vol: 0.8, gap: 0.5 }, { s: '@sub', vol: 0.6 }],
  barrel_burst: [{ s: 'impact_big', vol: 0.6, gap: 0.3 }],
  glass_fine: [{ s: 'glass_rain', vol: 0.45, delay: 0.08, gap: 1.5 }], chandelier: [{ s: 'glass_rain', vol: 0.6, delay: 0.15, gap: 1.5 }, { s: '@sub', vol: 0.5 }], aquarium: [{ s: 'glass_rain', vol: 0.4, delay: 0.05, gap: 1.5 }],
  explosion: [], mega_collapse: [],
};
// 見せ場の 大きな音: スローの こもり・低い音に しない(頭の「ドーン」を 明るく)
const BRIGHT = new Set(['room_collapse', 'mega_collapse', 'wall_burst', 'explosion', 'clear_sting', 'target_down']);
// いっぱいのとき 先に止めてよい 小さな音(がれき・かけら)
const CHEAP = new Set(['debris', 'shards', 'rubble_trickle', 'concrete', 'wood', 'plastic', 'paper', 'soft', 'glass_small', 'casing', 'impact', 'bottle_break', 'ceramic_break', 'heavy_land', 'tire_bounce']);
const PENTA = [0, 2, 4, 7, 9];
const STEP = (k) => Math.pow(2, (PENTA[k % 5] + 12 * Math.floor(k / 5)) / 12);

export const Sound = {
  raw: {}, buf: {}, ready: false, _rev: null, _ctx: null, _act: [], _lastT: {}, _lastV: {}, _layT: {},
  _hitT: -9, _streak: 0, _inShot: false, _hitInShot: false, _bigInShot: false, _manualCombo: false, _manualHit: false, _slowT: -9,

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
    this._decoding = true; this._ctx = c;
    // 部屋の響き: 1.6秒の残響(初めは明るく、だんだんこもる)
    const len = Math.floor(c.sampleRate * 1.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; const a = 0.9 - t * 0.85; lp = lp * a + (Math.random() * 2 - 1) * (1 - a); d[i] = lp * Math.pow(1 - t, 2.6) * (i < c.sampleRate * 0.012 ? i / (c.sampleRate * 0.012) : 1); } }
    this._rev = c.createConvolver(); this._rev.buffer = ir;
    const wet = c.createGain(); wet.gain.value = 0.55;
    this._rev.connect(wet).connect(this._bus());
    for (const [name, list] of Object.entries(this.raw)) {
      const arr = [];
      for (const ab of list) { try { const b = await c.decodeAudioData(ab.slice(0)); arr.push({ b, lv: loud(b), k: 1 }); } catch (e) { console.warn('音が読めない', name); } }
      // 種類どうしの大きさをそろえる(いちばん強い 0.1秒の強さを 種類の平均に。±10dB まで)
      if (arr.length > 1) { const avg = arr.reduce((s, x) => s + Math.log(x.lv), 0) / arr.length; for (const x of arr) x.k = Math.min(3.2, Math.max(0.32, Math.exp(avg) / x.lv)); }
      this.buf[name] = arr;
    }
    this.ready = true; this._decoding = false;
  },
  _bus() { return Audio.fxBus || Audio.sfxBus; },

  // 鳴らす。opt { vol, pitch, dist(m), pan(-1〜1), minGap(秒), ui(スロー・響きの影響を受けない) }
  play(name, opt) {
    try { this._play(name, opt || {}); } catch (e) { console.warn('音 ' + name, e); }
  },
  _play(name, opt) {
    const c = Audio.ctx;
    if (!c || Audio.muted || c.state !== 'running') return;
    if (this._ctx && this._ctx !== c) { this.ready = false; this._rev = null; this.buf = {}; this._act = []; }   // 音の装置が作り直された
    if (!this.ready) this.decode();
    const now = c.currentTime;
    const gap = opt.minGap != null ? opt.minGap : 0.03;
    if (now - (this._lastT[name] || -9) < gap) return;
    this._lastT[name] = now;
    // 撃って当たった: コンボを数える(撃つ音と 同じ瞬間に鳴った 壊れる音)
    //   「同じ瞬間」= 撃つ処理(shoot)の中で 続けて呼ばれた音。処理が終わると しるしを消す
    let hitBoost = 1;
    if (name === 'shot') { this._inShot = true; this._hitInShot = false; this._bigInShot = false; queueMicrotask(() => { this._inShot = false; }); }
    else if (this._inShot && HIT.has(name) && !this._hitInShot) {
      this._hitInShot = true;
      this._streak = now - this._hitT < 1.1 ? this._streak + 1 : 1; this._hitT = now;
      hitBoost = 1 + Math.min(0.3, this._streak * 0.02);
      this._voice('impact', { vol: 0.9 * hitBoost * (opt.vol != null ? opt.vol : 1), pitch: 1 + Math.min(0.08, this._streak * 0.005), dist: opt.dist, pan: opt.pan });
      if (!this._manualCombo && this._streak >= 5 && this._streak % 5 === 0) this.combo(this._streak, true);
    } else if (this._inShot && this._hitInShot && !this._bigInShot && !this._manualHit && (name === 'debris' || name === 'pillar_crack')) {
      this._bigInShot = true; this._voice('impact_big', { vol: 0.75, dist: opt.dist, pan: opt.pan }); this._synth('@sub', now, 0.45);   // 大当たり(一度に6個以上)
    }
    const played = this._voice(name, Object.assign({}, opt, { vol: (opt.vol != null ? opt.vol : 1) * hitBoost }));
    if (!played) return;
    // 重ねる音
    const L = LAYERS[name];
    if (L) for (const l of L) {
      const key = name + '>' + l.s;
      if (l.gap && now - (this._layT[key] || -9) < l.gap) continue;
      if (l.prob != null && Math.random() > l.prob) continue;
      this._layT[key] = now;
      const d = Array.isArray(l.delay) ? l.delay[0] + Math.random() * (l.delay[1] - l.delay[0]) : l.delay || 0;
      const v = l.vol * (opt.vol != null ? opt.vol : 1);
      if (l.s[0] === '@') this._synth(l.s, now + d, v);
      else if (d > 0) setTimeout(() => this._voice(l.s, { vol: v, dist: opt.dist, pan: opt.pan }), d * 1000);
      else this._voice(l.s, { vol: v, dist: opt.dist, pan: opt.pan });
    }
    // 大きい音で BGM を下げる(大物ほど深く)
    if (Audio.bgmGain) {
      const deep = name === 'room_collapse' || name === 'wall_burst' || name === 'mega_collapse' || name === 'explosion' ? 0.3 : name === 'crumble' || name === 'glass_big' || name === 'ceiling_fall' ? 0.5 : 0;
      if (deep) { const bg = Audio.bgmGain.gain; bg.cancelScheduledValues(now); bg.setValueAtTime(deep, now); bg.linearRampToValueAtTime(1, now + (deep < 0.4 ? 1.4 : 0.8)); }
    }
  },

  // 1つの音を鳴らす(重ねは しない)。鳴ったら true
  _voice(name, opt) {
    const c = Audio.ctx; if (!c) return false;
    const now = c.currentTime;
    let src = name, list = null;
    for (const n of ALIAS[name] || [name]) { const l = this.buf[n]; if (l && l.length) { src = n; list = l; break; } }
    if (!list) { const s = SYNTH[name]; if (s) Audio.play(s, { vol: opt.vol, size: opt.size }); return !!s; }
    // 同じ音が多すぎるときは いちばん古いのを止める
    this._act = this._act.filter((a) => a.end > now);
    const same = this._act.filter((a) => a.name === src);
    if (same.length >= (MAXV[src] || 4)) { const o = same[0]; try { o.g.gain.setTargetAtTime(0, now, 0.03); o.s.stop(now + 0.15); } catch (e) {} o.end = 0; }
    const ui = !!opt.ui, bright = BRIGHT.has(src);
    if (!ui) {   // 合図(ui)は 数えない。いっぱいなら 古い がれきの音から 止める
      const live = this._act.filter((a) => !a.ui);
      if (live.length >= 24) {
        const o = live.find((a) => CHEAP.has(a.name)) || (bright ? live.find((a) => !BRIGHT.has(a.name)) : null);
        if (!o) return false;
        try { o.g.gain.setTargetAtTime(0, now, 0.02); o.s.stop(now + 0.1); } catch (e) {} o.end = 0; this._act = this._act.filter((a) => a !== o);
      }
    }
    // 同じ種類が 続かないように
    let vi = (Math.random() * list.length) | 0;
    if (list.length > 1 && vi === this._lastV[src]) vi = (vi + 1 + ((Math.random() * (list.length - 1)) | 0)) % list.length;
    this._lastV[src] = vi;
    const it = list[vi];
    const s = c.createBufferSource(); s.buffer = it.b;
    const pv = PVAR[src] != null ? PVAR[src] : 0.14;
    let pitch = (opt.pitch || 1) * (1 + (Math.random() - 0.5) * pv);
    if (Audio._slow && !ui && !bright) pitch *= 0.72;
    s.playbackRate.value = pitch;
    const dist = Math.max(0, opt.dist || 0);
    // 同時に たくさん鳴っているときは 1つずつを 少し小さく(割れない)
    const crowd = ui ? 1 : 1 / Math.sqrt(1 + Math.max(0, this._act.length - 6) * 0.12);
    const g = c.createGain(); g.gain.value = (opt.vol != null ? opt.vol : 1) * it.k * (GAIN[src] || 1) * crowd * (0.92 + Math.random() * 0.16) / (1 + dist * 0.09);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(1800, 18000 * Math.exp(-dist * 0.08)); lp.Q.value = 0.5;
    let out = lp;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, opt.pan || 0)); lp.connect(p); out = p; }
    s.connect(lp); out.connect(g); g.connect(ui || bright ? Audio.sfxBus : this._bus());   // 見せ場の音は こもりの道を 通さない
    if (this._rev && !opt.ui) { const w = c.createGain(); w.gain.value = Math.min(0.75, 0.18 + dist * 0.035); g.connect(w).connect(this._rev); }
    s.start(now);
    const end = now + it.b.duration / pitch + 0.05;
    this._act.push({ name: src, s, g, end, ui });
    s.onended = () => { try { g.disconnect(); } catch (e) {} };
    return true;
  },

  // 合成の低音(スマホのスピーカーでも聞こえるよう 少し高めの倍音も)
  _synth(kind, t, v) {
    const c = Audio.ctx; if (!c || v <= 0) return;
    const bus = this._bus();
    const one = (type, f0, f1, dur, gain, a) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
      o.onended = () => { try { g.disconnect(); } catch (e) {} };
    };
    if (kind === '@sub') { if (t - (this._subT || -9) < 0.6 && v <= (this._subV || 0) * 1.3) return; this._subT = t; this._subV = v; }   // 地ひびきが 重なって 濁らないように
    const sl = Audio._slow ? 0.72 : 1;
    if (kind === '@kick') { one('sine', 150 * sl, 45, 0.11, 0.42 * v, 0.002); one('triangle', 300 * sl, 90, 0.05, 0.12 * v, 0.001); }   // 撃つ「ドン」
    else if (kind === '@thump') { one('sine', 110 * sl, 38, 0.16, 0.38 * v, 0.003); }   // 重い物が落ちた
    else if (kind === '@sub') { one('sine', 75 * sl, 28, 1.1, 0.55 * v, 0.01); one('triangle', 150 * sl, 50, 0.35, 0.16 * v, 0.004); }   // 爆発・崩れの 地ひびき
  },

  // コンボの合図(n = 何連続か)。1段ずつ高くなる。見た目係が呼んだら 自動の数えは止める
  combo(n, auto) {
    try {
      if (!auto) this._manualCombo = true;
      const c = Audio.ctx; if (!c || Audio.muted || c.state !== 'running') return;
      const k = Math.min(7, Math.max(0, Math.floor((n || 0) / 5) - 1));   // 5・10・15…連続で 1段ずつ上がる(8段目で止まる。高すぎると耳が痛い)
      this._voice('combo_chime', { vol: 0.75 + Math.min(0.3, k * 0.04), pitch: STEP(k) * 0.8, ui: true });
    } catch (e) {}
  },
  // 1発で壊れた数に合わせて 重さを足す(見た目係用。呼んだら 自動の大当たり検出は止める)
  hit(n, opt) {
    try {
      this._manualHit = true;
      const c = Audio.ctx; if (!c || Audio.muted || c.state !== 'running' || !n) return;
      opt = opt || {};
      if (n >= 6) this._voice('impact_big', { vol: n >= 15 ? 0.9 : 0.6, dist: opt.dist, pan: opt.pan });
      if (n >= 15) this._synth('@sub', c.currentTime, 0.6);
    } catch (e) {}
  },
  // スローに入る/戻る(audio.js から呼ばれる)
  _onSlow(on) {
    const c = Audio.ctx; if (!c) return;
    const now = c.currentTime;
    if (on) { if (now - this._slowT < 0.8) return; this._slowT = now; this._voice('slow_in', { vol: 1, ui: true }); }
    else if (now - this._slowT > 0.25) this._voice('slow_out', { vol: 1, ui: true });
  },
  // audio.js の合成の合図に 本物の音を 重ねる/置きかえる(true = 合成は鳴らさない)
  _hook(name, opt) {
    if (!this.ready) return false;
    if (name === 'perfect' && this.buf.clear_sting) { this._voice('clear_sting', { vol: 1, ui: true }); Audio.play('fwOpen', { vol: 0.5 }); return true; }
    if (name === 'finish') { this._voice('impact_big', { vol: 0.8, ui: true }); this._synth('@sub', Audio.ctx.currentTime, 0.6); }
    if (name === 'comboBig') this._voice('combo_chime', { vol: 0.9, pitch: 1.5, ui: true });
    void opt; return false;
  },
};

// いちばん強い 0.1秒の強さ(RMS)
function loud(b) {
  const d = b.getChannelData(0), n = Math.max(1, Math.floor(b.sampleRate * 0.1)), step = 4;
  let s = 0, best = 0, cnt = 0;
  for (let i = 0; i < d.length; i += step) { s += d[i] * d[i]; cnt++; if (i >= n) { const j = i - n; s -= d[j - (j % step)] * d[j - (j % step)]; cnt--; } if (s > best) best = s; }
  return Math.sqrt(best / Math.max(1, Math.min(cnt, n / step))) || 1e-4;
}

Audio.hook = (name, opt) => Sound._hook(name, opt);
Audio.onSlow = (on) => Sound._onSlow(on);
