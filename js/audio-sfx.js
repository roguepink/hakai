// 効果音の合成(設計書 5-2)。ファイルなし。各音 = { len(秒), max(同時に鳴らせる数), build(K, t, o) }
//   K = 道具箱 { ctx, out, noise(ノイズのバッファ), tone(), burst(), click() }、t = 鳴らす時刻、o = { pitch, vol, size }
const SEMI = Math.pow(2, 1 / 12);
const PENTA = [0, 2, 4, 7, 9];
const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];   // ド レ ミ ファ ソ ラ シ ド

// ---------- 道具箱 ----------
export function makeNoise(ctx) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}
// 1声ぶんの道具箱(出口 out に つなぐ)。音ごとに作る(閉包だけ・軽い)
export function makeKit(ctx, out, noise) {
  const env = (g, t, a, peak, dur, curve) => {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    if (curve === 'lin') g.gain.linearRampToValueAtTime(0.0001, t + dur); else g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  };
  const K = {
    ctx, out, noise,
    // オシレーター 1音。f0 → f1 に dur で動く
    tone(t, { type = 'sine', f0 = 440, f1, dur = 0.2, gain = 0.3, a = 0.003, dest, curve }) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
      env(g, t, a, gain, dur, curve);
      o.connect(g).connect(dest || out); o.start(t); o.stop(t + dur + 0.02);
      return g;
    },
    // ノイズ + フィルター 1発
    burst(t, { type = 'bandpass', freq = 1000, freqEnd, Q = 1, dur = 0.1, gain = 0.3, a = 0.002, dest }) {
      const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
      s.playbackRate.value = 0.8 + Math.random() * 0.4;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = Q;
      if (freqEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
      const g = ctx.createGain(); env(g, t, a, gain, dur);
      s.connect(f).connect(g).connect(dest || out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
      return g;
    },
    // 短いクリック(パキ・パラ)
    click(t, gain = 0.2, freq = 2500) { K.burst(t, { type: 'bandpass', freq, Q: 3, dur: 0.025, gain }); },
    // 倍音(金属)
    partials(t, base, ratios, dur, gain, type = 'sine') { for (let i = 0; i < ratios.length; i++) K.tone(t, { type, f0: base * ratios[i], dur: dur * (1 - i * 0.12), gain: gain / (i + 1) }); },
    // 軽い歪み
    shaper() {
      if (K._sh) return K._sh;
      const ws = ctx.createWaveShaper(); const c = new Float32Array(257);
      for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 1.8); }
      ws.curve = c; ws.connect(out); K._sh = ws; return ws;
    },
  };
  return K;
}

const P = (o) => (o && o.pitch) || 1;
const V = (o) => (o && o.vol) || 1;

// ---------- 音の一覧 ----------
export const SFX = {
  // 銃声は小さく短く(壊れる音 > 銃声。2026-12-19 見る係 ★★★2: 前はピーク 0.77 → 今 0.3 くらい)。連射中は audio.js がさらに 0.7倍
  shot:   { len: 0.08, max: 4, build(K, t, o) { K.burst(t, { freq: 1700 * P(o), Q: 1, dur: 0.045, gain: 0.13 * V(o), dest: K.shaper() }); K.tone(t, { f0: 170 * P(o), f1: 60, dur: 0.045, gain: 0.12 * V(o), dest: K.shaper() }); K.tone(t + 0.005, { f0: 120, f1: 48, dur: 0.075, gain: 0.07 * V(o) }); } },   // 最後: 低い「ドン」の芯(手ごたえ・大きさは上げない)
  miss:   { len: 0.03, max: 2, build(K, t, o) { K.burst(t, { type: 'highpass', freq: 3000, dur: 0.025, gain: 0.12 * V(o) }); } },
  // ここから 壊れる音: ピーク 0.4〜0.5(銃声より大きく)
  glass:  { len: 0.3, max: 4, merge: true, build(K, t, o) {
    K.burst(t, { type: 'highpass', freq: 5000, dur: 0.15 * (o.long || 1), gain: 0.55 * V(o) });
    K.burst(t, { freq: 2600 * P(o), Q: 1.5, dur: 0.07, gain: 0.4 * V(o) });   // 「パ」の芯(スマホでも聞こえる中くらいの高さ)
    const n = 3 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) K.tone(t + Math.random() * 0.12, { f0: (3000 + Math.random() * 4000) * P(o), dur: 0.06, gain: 0.12 * V(o) });
  } },
  // 大きいガラスの 1発目: 「ピキッ」(ひびが入る)
  glassCrack:{ len: 0.12, max: 3, build(K, t, o) { K.click(t, 0.95 * V(o), 3200 * P(o)); K.tone(t, { f0: 2400 * P(o), f1: 1700, dur: 0.06, gain: 0.12 * V(o) }); K.click(t + 0.035, 0.45 * V(o), 4200 * P(o)); } },
  bottle: { len: 0.25, max: 4, merge: true, build(K, t, o) {
    K.burst(t, { freq: 2500 * P(o), Q: 2, dur: 0.12, gain: 0.5 * V(o) });
    K.tone(t, { f0: 600 * P(o), dur: 0.05, gain: 0.3 * V(o) });
    for (let i = 0; i < 2; i++) K.tone(t + 0.02 + Math.random() * 0.08, { f0: (2000 + Math.random() * 2000) * P(o), dur: 0.05, gain: 0.1 * V(o) });
  } },
  wood:   { len: 0.3, max: 3, merge: true, build(K, t, o) {
    K.burst(t, { type: 'lowpass', freq: 1400 * P(o), freqEnd: 300, dur: 0.12, gain: 0.8 * V(o) });
    K.burst(t, { freq: 700 * P(o), Q: 1.2, dur: 0.06, gain: 0.35 * V(o) });   // 「バキ」の芯
    const n = 3 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) K.click(t + Math.random() * 0.1, 0.3 * V(o), 1800 * P(o));
  } },
  // 木・石の 1発目の「ピシッ」: 前は 0.04 で聞こえなかった → 0.15 くらい
  crack:  { len: 0.08, max: 3, build(K, t, o) { K.click(t, 0.95 * V(o), 1600 * P(o)); K.click(t + 0.03, 0.7 * V(o), 2200 * P(o)); K.burst(t, { freq: 900 * P(o), Q: 1, dur: 0.03, gain: 0.12 * V(o) }); } },
  dent:   { len: 0.15, max: 3, build(K, t, o) { K.partials(t, (220 + Math.random() * 180) * P(o), [1, 1.6, 2.3, 3.1], 0.15, 0.26 * V(o)); K.burst(t, { freq: 3000, dur: 0.02, gain: 0.15 }); } },
  // 金属の穴・外れる: 「ガン」+ 外れたら床で「カラン」(o.drop)
  metal:  { len: 0.8, max: 3, merge: true, build(K, t, o) {
    K.burst(t, { freq: 3000, dur: 0.04, gain: 0.3 * V(o) }); K.partials(t, (220 + Math.random() * 180) * P(o), [1, 1.6, 2.3, 3.1], 0.7, 0.3 * V(o));
    if (o && o.drop) { K.partials(t + 0.18, 140 * P(o), [1, 1.48, 2.2], 0.35, 0.18 * V(o)); K.partials(t + 0.3, 900 * P(o), [1, 1.7, 2.6], 0.12, 0.08 * V(o)); }
  } },
  stone:  { len: 0.5, max: 2, merge: true, build(K, t, o) {
    K.burst(t, { type: 'lowpass', freq: 400, dur: 0.4, gain: 0.7 * V(o) }); K.tone(t, { f0: 60, dur: 0.2, gain: 0.3 * V(o) });
    const n = 6 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) K.click(t + Math.random() * 0.3, 0.16, 1200 + Math.random() * 800);
  } },
  fall:   { len: 0.5, max: 2, build(K, t, o) { K.burst(t, { freq: 800, freqEnd: 300, Q: 1, dur: 0.5, gain: 0.12 * V(o), a: 0.05 }); } },
  thud:   { len: 0.2, max: 2, build(K, t, o) { K.tone(t, { f0: 80, f1: 30, dur: 0.15, gain: 0.5 * V(o) }); K.burst(t, { type: 'lowpass', freq: 600, dur: 0.1, gain: 0.3 * V(o) }); } },
  boom:   { len: 0.6, max: 2, build(K, t, o) { K.tone(t, { f0: 60, f1: 20, dur: 0.4, gain: 0.6 * V(o) }); K.burst(t, { type: 'lowpass', freq: 500, dur: 0.5, gain: 0.5 * V(o) }); K.burst(t, { type: 'highpass', freq: 2000, dur: 0.08, gain: 0.25 }); } },
  soft:   { len: 0.1, max: 2, build(K, t, o) { K.burst(t, { type: 'lowpass', freq: 700, dur: 0.09, gain: 1.4 * V(o) }); K.burst(t, { freq: 400, Q: 1, dur: 0.06, gain: 0.6 * V(o) }); } },
  wallHit:{ len: 0.08, max: 3, build(K, t, o) { K.burst(t, { type: 'lowpass', freq: 800, dur: 0.06, gain: 0.3 * V(o) }); K.tone(t, { f0: 120, dur: 0.05, gain: 0.2 }); } },
  collapse:{ len: 1.2, max: 1, build(K, t, o) { for (let i = 0; i < 3; i++) SFX.stone.build(K, t + i * 0.3, o); SFX.thud.build(K, t + 1.0, o); } },
  wind:   { len: 1.5, max: 1, build(K, t) { K.burst(t, { type: 'bandpass', freq: 500, freqEnd: 900, Q: 0.7, dur: 1.5, gain: 0.12, a: 0.3 }); } },
  roll:   { len: 0.3, max: 2, build(K, t, o) { K.burst(t, { type: 'lowpass', freq: 200, dur: 0.3, gain: 0.15 * V(o), a: 0.05 }); } },
  // 花火を撃った瞬間: 「シュッ」(点火)+ ヒュー
  fwUp:   { len: 1.0, max: 3, build(K, t) { K.burst(t, { type: 'highpass', freq: 2500, freqEnd: 5000, dur: 0.14, gain: 0.3 }); K.burst(t, { freq: 900, Q: 1, dur: 0.06, gain: 0.18 }); K.tone(t + 0.05, { f0: 400, f1: 1200, dur: 0.95, gain: 0.12, a: 0.05 }); } },
  fwOpen: { len: 0.8, max: 3, build(K, t, o) { K.tone(t, { f0: 50, f1: 25, dur: 0.3, gain: 0.5 * V(o) }); K.burst(t, { freq: 2000, dur: 0.3, gain: 0.3 }); for (let i = 0; i < 10; i++) K.click(t + Math.random() * 0.6, 0.1, 2000 + Math.random() * 2000); } },
  // コンボ: ペンタトニックを コンボ数で上がる。上がるのは 2オクターブまで(耳に刺さらないように)。
  //   15コンボを超えたら 高さはそのまま、下に5度の和音を足して太くする。鳴らすのは 0.06秒に1回まで(audio.js minGap)
  combo:  { len: 0.1, max: 1, cut: true, minGap: 0.06, build(K, t, o) {
    const n0 = Math.max(1, (o && o.n) || 1) - 1, n = Math.min(n0, 14);
    const f = 523.25 * Math.pow(SEMI, PENTA[n % 5] + 12 * Math.min(2, Math.floor(n / 5)));
    if (o && o.piano) { K.tone(t, { f0: f, dur: 0.3, gain: 0.14 }); K.tone(t, { type: 'triangle', f0: f * 1.003, dur: 0.22, gain: 0.08 }); if (n0 >= 15) K.tone(t, { f0: f / 1.5, dur: 0.25, gain: 0.08 }); return; }   // 楽器店はピアノの音色
    K.tone(t, { type: 'triangle', f0: f, dur: 0.08, gain: 0.16 });
    if (n0 >= 15) { K.tone(t, { type: 'triangle', f0: f / 1.5, dur: 0.09, gain: 0.1 }); K.tone(t, { f0: f / 2, dur: 0.1, gain: 0.08 }); }
  } },
  comboBig:{ len: 0.2, max: 1, build(K, t) { for (const s of [0, 4, 7]) K.tone(t, { type: 'triangle', f0: 523.25 * Math.pow(SEMI, s), dur: 0.2, gain: 0.14 }); } },
  count:  { len: 0.1, max: 1, build(K, t) { K.tone(t, { f0: 880, dur: 0.08, gain: 0.2 }); } },
  go:     { len: 0.3, max: 1, build(K, t) { K.tone(t, { f0: 1320, dur: 0.3, gain: 0.2 }); for (const s of [0, 4, 7]) K.tone(t, { type: 'triangle', f0: 659.25 * Math.pow(SEMI, s), dur: 0.3, gain: 0.1 }); } },
  tick:   { len: 0.04, max: 1, build(K, t) { K.tone(t, { f0: 1000, dur: 0.04, gain: 0.1 }); } },
  finish: { len: 0.5, max: 1, build(K, t) { K.tone(t, { f0: 660, f1: 330, dur: 0.4, gain: 0.2 }); SFX.thud.build(K, t + 0.4, { vol: 0.7 }); } },
  result: { len: 0.6, max: 1, build(K, t) { [0, 4, 7, 12].forEach((s, i) => K.tone(t + i * 0.1, { type: 'triangle', f0: 523.25 * Math.pow(SEMI, s), dur: 0.25, gain: 0.14 })); } },
  star:   { len: 0.15, max: 1, build(K, t) { K.tone(t, { f0: 2000, dur: 0.15, gain: 0.12 }); K.tone(t, { f0: 3000, dur: 0.1, gain: 0.05 }); } },
  perfect:{ len: 1.2, max: 1, build(K, t) { [0, 4, 7, 12].forEach((s) => K.tone(t, { type: 'triangle', f0: 523.25 * Math.pow(SEMI, s), dur: 0.5, gain: 0.1 })); [2, 6, 9, 14].forEach((s) => K.tone(t + 0.45, { type: 'triangle', f0: 523.25 * Math.pow(SEMI, s), dur: 0.7, gain: 0.1 })); SFX.fwOpen.build(K, t + 0.5, { vol: 0.6 }); } },
  ui:     { len: 0.03, max: 1, build(K, t) { K.tone(t, { f0: 1200, dur: 0.03, gain: 0.1 }); } },
  swing:  { len: 0.15, max: 2, build(K, t) { K.burst(t, { type: 'highpass', freq: 4000, dur: 0.02, gain: 0.1 }); K.tone(t, { type: 'square', f0: 120, dur: 0.05, gain: 0.03 }); } },
  snap:   { len: 0.1, max: 2, build(K, t) { K.click(t, 0.25, 3000); K.tone(t, { f0: 300, f1: 120, dur: 0.08, gain: 0.12 }); } },

  // ---------- 2人目の係が足した音(設計書 5-2 の残り) ----------
  // 楽器(inst:*)。o.note = 音階の番号(0〜7)
  drum:   { len: 0.3, max: 2, build(K, t, o) { K.tone(t, { f0: 150 * P(o), f1: 50, dur: 0.22, gain: 0.6 * V(o) }); K.burst(t, { type: 'lowpass', freq: 400, dur: 0.05, gain: 0.3 }); } },
  tom:    { len: 0.3, max: 2, build(K, t, o) { K.tone(t, { f0: 230 * P(o), f1: 90, dur: 0.26, gain: 0.45 * V(o) }); K.click(t, 0.12, 900); } },
  snare:  { len: 0.2, max: 2, build(K, t, o) { K.burst(t, { freq: 1800, Q: 0.7, dur: 0.16, gain: 0.4 * V(o) }); K.tone(t, { f0: 200 * P(o), f1: 120, dur: 0.07, gain: 0.3 * V(o) }); } },
  cymbal: { len: 1.2, max: 2, build(K, t, o) { K.burst(t, { type: 'highpass', freq: 6000, dur: 1.1, gain: 0.28 * V(o) }); K.burst(t, { type: 'bandpass', freq: 9000, Q: 2, dur: 0.3, gain: 0.15 }); K.click(t, 0.1, 4000); } },
  hihat:  { len: 0.1, max: 2, build(K, t, o) { K.burst(t, { type: 'highpass', freq: 8000, dur: 0.09, gain: 0.25 * V(o) }); } },
  piano:  { len: 0.9, max: 3, merge: true, build(K, t, o) {
    const f = 261.63 * Math.pow(SEMI, SCALE[((o && o.note) || 0) % 8]) * (o && o.octave ? Math.pow(2, o.octave) : 1);
    K.tone(t, { f0: f, dur: 0.8, gain: 0.22 * V(o) }); K.tone(t, { type: 'triangle', f0: f * 1.003, dur: 0.6, gain: 0.12 * V(o) }); K.tone(t, { f0: f * 2, dur: 0.25, gain: 0.05 * V(o) }); K.click(t, 0.06, 1500);
  } },
  pianoLid:{ len: 0.6, max: 1, build(K, t, o) { SFX.wood.build(K, t, o); for (const s of [0, 4, 7]) K.tone(t + 0.02, { type: 'triangle', f0: 130.81 * Math.pow(SEMI, s), dur: 0.5, gain: 0.08 }); } },
  pianoLeg:{ len: 0.3, max: 2, build(K, t, o) { SFX.crack.build(K, t, o); K.tone(t, { type: 'triangle', f0: 98, dur: 0.25, gain: 0.1 }); } },
  // 胴が落ちて「ジャーン!」: 低い音のかたまり+ノイズ+ドスン
  pianoCrash:{ len: 1.8, max: 1, build(K, t, o) {
    for (const s of [0, 1, 3, 4, 6, 7, 10, 12]) { const g = 0.09 * V(o); K.tone(t + Math.random() * 0.03, { f0: 65.4 * Math.pow(SEMI, s), dur: 1.6, gain: g }); K.tone(t, { type: 'triangle', f0: 65.4 * Math.pow(SEMI, s) * 2.004, dur: 1.2, gain: g * 0.5 }); }
    K.burst(t, { type: 'lowpass', freq: 900, freqEnd: 200, dur: 0.5, gain: 0.5 * V(o) }); SFX.thud.build(K, t, { vol: 1.2 }); SFX.wood.build(K, t + 0.05, { vol: 1.2 });
  } },
  guitar: { len: 0.7, max: 2, merge: true, build(K, t, o) {
    const root = 82.41 * Math.pow(SEMI, ((o && o.note) || 0) % 12) * 2;
    [0, 7, 12, 16].forEach((s, i) => { const g = K.ctx.createGain(); const f = K.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(400, t + 0.6); f.connect(K.out); K.tone(t + i * 0.015, { type: 'sawtooth', f0: root * Math.pow(SEMI, s), dur: 0.6, gain: 0.07 * V(o), dest: f }); void g; });
    K.click(t, 0.1, 2500);
  } },
  brass:  { len: 0.45, max: 2, build(K, t, o) {
    const f = 196 * Math.pow(SEMI, SCALE[((o && o.note) || 0) % 8]);
    const fl = K.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 2000; fl.connect(K.out);
    K.tone(t, { type: 'sawtooth', f0: f * 0.97, f1: f, dur: 0.4, gain: 0.16 * V(o), a: 0.04, dest: fl, curve: 'lin' }); K.tone(t, { type: 'square', f0: f * 2, dur: 0.3, gain: 0.03 * V(o), a: 0.05, dest: fl });
  } },
  gong:   { len: 2.5, max: 2, build(K, t, o) {
    const base = 110 * P(o);
    [1, 1.48, 2.0, 2.56, 3.1, 4.2].forEach((r, i) => K.tone(t, { f0: base * r, dur: 2.5 - i * 0.3, gain: 0.14 / (1 + i * 0.6) * V(o), a: 0.015 + i * 0.01 }));
    K.burst(t, { type: 'lowpass', freq: 1000, dur: 0.1, gain: 0.2 * V(o) });
  } },
  // ハープ: 8音を 40ms ずつずらして(グリッサンド)
  harp:   { len: 0.9, max: 2, build(K, t, o) { for (let i = 0; i < 8; i++) { const f = 392 * Math.pow(SEMI, SCALE[i]); K.tone(t + i * 0.04, { f0: f, dur: 0.5, gain: 0.1 * V(o) }); K.tone(t + i * 0.04, { type: 'triangle', f0: f * 2, dur: 0.25, gain: 0.03 }); } } },
  pluck:  { len: 0.4, max: 2, build(K, t, o) { for (let i = 0; i < 2; i++) { const f = 392 * Math.pow(SEMI, SCALE[(i * 3 + ((o && o.note) || 0)) % 8]); K.tone(t + i * 0.05, { f0: f, dur: 0.35, gain: 0.1 * V(o) }); } } },
  amp:    { len: 0.5, max: 2, build(K, t, o) { const fl = K.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 500; fl.connect(K.out); K.tone(t, { type: 'sawtooth', f0: 55, dur: 0.35, gain: 0.25 * V(o), dest: fl }); K.burst(t, { freq: 2500, Q: 1, dur: 0.12, gain: 0.2 * V(o) }); for (let i = 0; i < 4; i++) K.click(t + Math.random() * 0.3, 0.1, 3000); } },
  // 電器店・ボウリング・倉庫
  zap:    { len: 0.15, max: 3, merge: true, build(K, t, o) { K.burst(t, { freq: 3000 * P(o), Q: 2, dur: 0.08, gain: 0.25 * V(o) }); for (let i = 0; i < 4; i++) K.click(t + Math.random() * 0.1, 0.12, 4000 + Math.random() * 3000); K.tone(t, { type: 'square', f0: 60, dur: 0.06, gain: 0.05 }); } },
  neonPop:{ len: 0.15, max: 3, build(K, t, o) { K.click(t, 0.3, 3500); K.burst(t, { type: 'highpass', freq: 6000, dur: 0.07, gain: 0.2 * V(o) }); K.tone(t, { f0: 2600 * P(o), f1: 1800, dur: 0.1, gain: 0.08 }); } },
  can:    { len: 0.15, max: 4, merge: true, build(K, t, o) { K.partials(t, 900 * P(o), [1, 1.5, 2.7], 0.12, 0.14 * V(o)); K.click(t, 0.12, 3000); } },
  pin:    { len: 0.2, max: 4, merge: true, build(K, t, o) { K.tone(t, { type: 'triangle', f0: 1200 * P(o), f1: 700, dur: 0.07, gain: 0.18 * V(o) }); K.click(t, 0.2, 2200); K.burst(t, { type: 'lowpass', freq: 1200, freqEnd: 400, dur: 0.1, gain: 0.25 * V(o) }); } },
  // ストライク: ピンの音 10個を 50ms ずつ + 和音
  strike: { len: 1.0, max: 1, build(K, t, o) { for (let i = 0; i < 10; i++) SFX.pin.build(K, t + i * 0.05, { pitch: 0.9 + Math.random() * 0.3, vol: 0.7 }); [0, 4, 7, 12].forEach((s) => K.tone(t + 0.35, { type: 'triangle', f0: 523.25 * Math.pow(SEMI, s), dur: 0.6, gain: 0.12 })); void o; } },
  rollLoop:{ len: 0.35, max: 2, build(K, t, o) { K.burst(t, { type: 'lowpass', freq: 220 * P(o), dur: 0.33, gain: 0.14 * V(o), a: 0.04 }); K.click(t + Math.random() * 0.2, 0.04, 800); } },
  glassRain:{ len: 0.8, max: 1, build(K, t, o) { for (let i = 0; i < 6; i++) SFX.glass.build(K, t + i * 0.09, { vol: 0.6 * V(o), pitch: 0.9 + Math.random() * 0.3 }); } },

  // ---------- 3人目の係が足した音(ロビー・美術館・ショールーム・花火) ----------
  // シャンデリア: 鎖が切れる「キン・ブツッ」→ 長い「ヒュー」→ 床で「ガシャーン」
  chainSnap:{ len: 0.4, max: 1, build(K, t, o) { K.partials(t, 1250 * P(o), [1, 1.7, 2.6], 0.35, 0.12 * V(o)); K.click(t, 0.3, 3500); K.click(t + 0.03, 0.2, 2000); K.tone(t, { f0: 420, f1: 150, dur: 0.1, gain: 0.12 }); } },
  fallBig:{ len: 1.2, max: 1, build(K, t, o) { K.burst(t, { freq: 1100, freqEnd: 220, Q: 1.2, dur: 1.15, gain: 0.16 * V(o), a: 0.35 }); K.burst(t, { type: 'highpass', freq: 3000, dur: 1.0, gain: 0.04, a: 0.5 }); } },
  chandelierCrash:{ len: 1.8, max: 1, build(K, t, o) {
    K.tone(t, { f0: 70, f1: 24, dur: 0.6, gain: 0.42 * V(o) }); K.burst(t, { type: 'lowpass', freq: 700, freqEnd: 150, dur: 0.5, gain: 0.3 * V(o) });
    for (let i = 0; i < 4; i++) K.burst(t + i * 0.07, { type: 'highpass', freq: 4500 + i * 600, dur: 0.35, gain: 0.14 * V(o) });
    for (let i = 0; i < 26; i++) K.tone(t + Math.random() * 1.3, { f0: 2500 + Math.random() * 5000, dur: 0.07, gain: 0.05 * V(o) * (1 - i / 30) });
    K.partials(t + 0.02, 330, [1, 1.6, 2.3, 3.1], 1.2, 0.1 * V(o));
  } },
  // 石の柱が崩れる: 低い地鳴り+石の雨
  pillar: { len: 1.3, max: 1, build(K, t, o) {
    K.tone(t, { f0: 50, f1: 28, dur: 0.9, gain: 0.35 * V(o), a: 0.04 }); K.burst(t, { type: 'lowpass', freq: 320, dur: 1.1, gain: 0.4 * V(o), a: 0.05 });
    for (let i = 0; i < 16; i++) K.click(t + 0.1 + Math.random() * 1.0, 0.09, 900 + Math.random() * 900);
    K.tone(t + 0.85, { f0: 75, f1: 30, dur: 0.25, gain: 0.25 * V(o) });
  } },
  bell:   { len: 1.0, max: 2, build(K, t, o) { K.partials(t, 1760 * P(o), [1, 2.4, 3.9, 5.4], 0.9, 0.12 * V(o)); K.click(t, 0.06, 5000); } },
  // 車: ボディの「ゴン」・タイヤの空気・大破の「ドーン」
  carBody:{ len: 0.5, max: 2, build(K, t, o) { K.partials(t, 120 * P(o), [1, 1.48, 2.2, 2.95], 0.45, 0.22 * V(o)); K.burst(t, { type: 'lowpass', freq: 900, dur: 0.08, gain: 0.25 * V(o) }); K.click(t, 0.12, 2600); } },
  tirePop:{ len: 0.8, max: 2, build(K, t, o) { K.burst(t, { type: 'bandpass', freq: 1400, Q: 0.8, dur: 0.05, gain: 0.5 * V(o) }); K.tone(t, { f0: 160, f1: 60, dur: 0.08, gain: 0.3 * V(o) }); K.burst(t + 0.03, { type: 'highpass', freq: 3500, dur: 0.7, gain: 0.12 * V(o), a: 0.02 }); } },
  carWreck:{ len: 1.6, max: 1, build(K, t, o) {
    K.tone(t, { f0: 62, f1: 22, dur: 0.6, gain: 0.45 * V(o) }); K.burst(t, { type: 'lowpass', freq: 600, dur: 0.6, gain: 0.35 * V(o) }); K.burst(t, { type: 'highpass', freq: 2200, dur: 0.1, gain: 0.18 });
    K.partials(t + 0.03, 140, [1, 1.48, 2.2, 2.95, 3.9], 1.1, 0.14 * V(o));
    for (let i = 0; i < 3; i++) K.burst(t + 0.05 + i * 0.08, { type: 'highpass', freq: 5000, dur: 0.25, gain: 0.1 });
    for (let i = 0; i < 10; i++) K.tone(t + 0.05 + Math.random() * 0.5, { f0: 3000 + Math.random() * 4000, dur: 0.06, gain: 0.04 });
    K.tone(t + 0.55, { f0: 90, f1: 35, dur: 0.2, gain: 0.25 });
  } },
  // 花火: ロケットの「ヒュー」・小さい「パン」・パラパラ・尺玉
  rocket: { len: 0.8, max: 3, build(K, t, o) { K.tone(t, { f0: 900 * P(o), f1: 2600, dur: 0.7, gain: 0.07 * V(o), a: 0.02 }); K.burst(t, { type: 'bandpass', freq: 2500, freqEnd: 5000, Q: 2, dur: 0.6, gain: 0.06 }); } },
  pan:    { len: 0.3, max: 3, merge: true, build(K, t, o) { K.tone(t, { f0: 320 * P(o), f1: 90, dur: 0.07, gain: 0.3 * V(o) }); K.burst(t, { freq: 2400, Q: 1, dur: 0.08, gain: 0.22 * V(o) }); for (let i = 0; i < 4; i++) K.click(t + 0.03 + Math.random() * 0.2, 0.07, 2500 + Math.random() * 2500); } },
  crackle:{ len: 1.0, max: 2, build(K, t, o) { for (let i = 0; i < 18; i++) K.click(t + Math.random() * 0.9, 0.09 * V(o), 2000 + Math.random() * 3500); } },
  shakuUp:{ len: 2.0, max: 1, build(K, t, o) { K.tone(t, { f0: 260, f1: 1400, dur: 1.9, gain: 0.1 * V(o), a: 0.1 }); K.burst(t, { type: 'bandpass', freq: 800, freqEnd: 3000, Q: 1.5, dur: 1.8, gain: 0.05, a: 0.2 }); } },
  shakudama:{ len: 2.4, max: 1, build(K, t, o) {
    K.tone(t, { f0: 46, f1: 18, dur: 0.9, gain: 0.5 * V(o) }); K.burst(t, { type: 'lowpass', freq: 420, dur: 1.0, gain: 0.4 * V(o) }); K.burst(t, { type: 'highpass', freq: 1800, dur: 0.12, gain: 0.25 });
    for (let i = 0; i < 40; i++) K.click(t + 0.25 + Math.random() * 1.9, 0.08 * (1 - i / 50), 1800 + Math.random() * 4000);
    for (let i = 0; i < 8; i++) K.tone(t + 0.3 + Math.random() * 1.2, { f0: 3500 + Math.random() * 3000, dur: 0.12, gain: 0.03 });
  } },
};

// スマホのスピーカーは 200Hz より下がほとんど鳴らない。重い音(ドスン・ドーン)に 150〜400Hz の短い「ゴッ」と軽い歪みを重ねて、
// 低音の「倍音」がスマホでも聞こえるようにする(2026-12-19 見る係 ★★5)
function midThump(K, t, g, dur) {
  const d = dur || 0.09;
  K.burst(t, { type: 'bandpass', freq: 260, Q: 1.1, dur: d, gain: g, dest: K.shaper() });
  K.tone(t, { type: 'triangle', f0: 210, f1: 110, dur: d * 1.3, gain: g * 0.6, dest: K.shaper() });
}
for (const [name, g, dur] of [['thud', 0.28], ['boom', 0.18, 0.14], ['stone', 0.18], ['carWreck', 0.4, 0.16], ['shakudama', 0.4, 0.18], ['fwOpen', 0.3, 0.1], ['pillar', 0.35, 0.16], ['chandelierCrash', 0.3, 0.12], ['pianoCrash', 0.3, 0.12], ['drum', 0.2]]) {
  const def = SFX[name]; if (!def) continue;
  const b = def.build;
  def.build = (K, t, o) => { b(K, t, o); midThump(K, t, g * V(o), dur); };
}
