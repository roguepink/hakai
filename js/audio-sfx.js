// 効果音の合成(設計書 5-2)。ファイルなし。各音 = { len(秒), max(同時に鳴らせる数), build(K, t, o) }
//   K = 道具箱 { ctx, out, noise(ノイズのバッファ), tone(), burst(), click() }、t = 鳴らす時刻、o = { pitch, vol, size }
const SEMI = Math.pow(2, 1 / 12);
const PENTA = [0, 2, 4, 7, 9];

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
      const ws = ctx.createWaveShaper(); const c = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 1.8); }
      ws.curve = c; ws.connect(out); K._sh = ws; return ws;
    },
  };
  return K;
}

const P = (o) => (o && o.pitch) || 1;
const V = (o) => (o && o.vol) || 1;

// ---------- 音の一覧 ----------
export const SFX = {
  shot:   { len: 0.12, max: 4, build(K, t, o) { K.burst(t, { freq: 1500 * P(o), Q: 1, dur: 0.06, gain: 0.35 * V(o), dest: K.shaper() }); K.tone(t, { f0: 150 * P(o), f1: 40, dur: 0.08, gain: 0.45 * V(o), dest: K.shaper() }); } },
  miss:   { len: 0.03, max: 2, build(K, t, o) { K.burst(t, { type: 'highpass', freq: 3000, dur: 0.025, gain: 0.12 * V(o) }); } },
  glass:  { len: 0.3, max: 4, merge: true, build(K, t, o) {
    K.burst(t, { type: 'highpass', freq: 5000, dur: 0.15 * (o.long || 1), gain: 0.3 * V(o) });
    const n = 3 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) K.tone(t + Math.random() * 0.12, { f0: (3000 + Math.random() * 4000) * P(o), dur: 0.06, gain: 0.08 * V(o) });
  } },
  bottle: { len: 0.25, max: 4, merge: true, build(K, t, o) {
    K.burst(t, { freq: 2500 * P(o), Q: 2, dur: 0.12, gain: 0.3 * V(o) });
    K.tone(t, { f0: 600 * P(o), dur: 0.04, gain: 0.2 * V(o) });
    for (let i = 0; i < 2; i++) K.tone(t + 0.02 + Math.random() * 0.08, { f0: (2000 + Math.random() * 2000) * P(o), dur: 0.05, gain: 0.07 * V(o) });
  } },
  wood:   { len: 0.3, max: 3, merge: true, build(K, t, o) {
    K.burst(t, { type: 'lowpass', freq: 1200 * P(o), freqEnd: 300, dur: 0.12, gain: 0.5 * V(o) });
    const n = 3 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) K.click(t + Math.random() * 0.1, 0.18 * V(o), 1800 * P(o));
  } },
  crack:  { len: 0.06, max: 3, build(K, t, o) { K.click(t, 0.2 * V(o), 1600 * P(o)); K.click(t + 0.03, 0.14 * V(o), 2200 * P(o)); } },
  dent:   { len: 0.15, max: 3, build(K, t, o) { K.partials(t, (220 + Math.random() * 180) * P(o), [1, 1.6, 2.3, 3.1], 0.15, 0.16 * V(o)); K.burst(t, { freq: 3000, dur: 0.02, gain: 0.1 }); } },
  metal:  { len: 0.8, max: 3, merge: true, build(K, t, o) { K.burst(t, { freq: 3000, dur: 0.04, gain: 0.2 * V(o) }); K.partials(t, (220 + Math.random() * 180) * P(o), [1, 1.6, 2.3, 3.1], 0.7, 0.18 * V(o)); } },
  stone:  { len: 0.5, max: 2, merge: true, build(K, t, o) {
    K.burst(t, { type: 'lowpass', freq: 400, dur: 0.4, gain: 0.5 * V(o) }); K.tone(t, { f0: 60, dur: 0.2, gain: 0.3 * V(o) });
    const n = 6 + (Math.random() * 4 | 0); for (let i = 0; i < n; i++) K.click(t + Math.random() * 0.3, 0.1, 1200 + Math.random() * 800);
  } },
  fall:   { len: 0.5, max: 2, build(K, t, o) { K.burst(t, { freq: 800, freqEnd: 300, Q: 1, dur: 0.5, gain: 0.12 * V(o), a: 0.05 }); } },
  thud:   { len: 0.2, max: 2, build(K, t, o) { K.tone(t, { f0: 80, f1: 30, dur: 0.15, gain: 0.5 * V(o) }); K.burst(t, { type: 'lowpass', freq: 600, dur: 0.1, gain: 0.3 * V(o) }); } },
  boom:   { len: 0.6, max: 2, build(K, t, o) { K.tone(t, { f0: 60, f1: 20, dur: 0.4, gain: 0.6 * V(o) }); K.burst(t, { type: 'lowpass', freq: 500, dur: 0.5, gain: 0.5 * V(o) }); K.burst(t, { type: 'highpass', freq: 2000, dur: 0.08, gain: 0.25 }); } },
  soft:   { len: 0.08, max: 2, build(K, t, o) { K.burst(t, { type: 'lowpass', freq: 500, dur: 0.08, gain: 0.25 * V(o) }); } },
  wallHit:{ len: 0.08, max: 3, build(K, t, o) { K.burst(t, { type: 'lowpass', freq: 800, dur: 0.06, gain: 0.3 * V(o) }); K.tone(t, { f0: 120, dur: 0.05, gain: 0.2 }); } },
  collapse:{ len: 1.2, max: 1, build(K, t, o) { for (let i = 0; i < 3; i++) SFX.stone.build(K, t + i * 0.3, o); SFX.thud.build(K, t + 1.0, o); } },
  wind:   { len: 1.5, max: 1, build(K, t) { K.burst(t, { type: 'bandpass', freq: 500, freqEnd: 900, Q: 0.7, dur: 1.5, gain: 0.12, a: 0.3 }); } },
  roll:   { len: 0.3, max: 2, build(K, t, o) { K.burst(t, { type: 'lowpass', freq: 200, dur: 0.3, gain: 0.15 * V(o), a: 0.05 }); } },
  fwUp:   { len: 1.0, max: 3, build(K, t) { K.tone(t, { f0: 400, f1: 1200, dur: 1.0, gain: 0.08, a: 0.05 }); } },
  fwOpen: { len: 0.8, max: 3, build(K, t, o) { K.tone(t, { f0: 50, f1: 25, dur: 0.3, gain: 0.5 * V(o) }); K.burst(t, { freq: 2000, dur: 0.3, gain: 0.3 }); for (let i = 0; i < 10; i++) K.click(t + Math.random() * 0.6, 0.1, 2000 + Math.random() * 2000); } },
  // コンボ: ペンタトニックを コンボ数で上がる(21 で 3オクターブ上)
  combo:  { len: 0.1, max: 1, cut: true, build(K, t, o) { const n = Math.max(1, (o && o.n) || 1) - 1; const f = 523.25 * Math.pow(SEMI, PENTA[n % 5] + 12 * Math.min(3, Math.floor(n / 5))); K.tone(t, { type: 'triangle', f0: f, dur: 0.08, gain: 0.18 }); } },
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
};
