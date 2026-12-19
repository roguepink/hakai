// BGM(設計書 5-3): 8小節の 1ループを OfflineAudioContext で 1回だけ作り、AudioBufferSourceNode の loop で流す。
//   部品: ベース(triangle・8分)+ 和音のパッド(sawtooth 2本・lowpass 800)+ ハイハット(ノイズ)+ キック(1・3拍)。派手すぎない。
const SR = 24000;
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
// mood ごとの和音の進行(度数・長/短)とハイハットの細かさ
const MOODS = {
  light:    { prog: [[0, 'M'], [5, 'M'], [9, 'm'], [7, 'M']], hat: 8,  pad: 0.5, kick: [0, 2] },
  groove:   { prog: [[0, 'm'], [5, 'M'], [10, 'M'], [7, 'M']], hat: 16, pad: 0.4, kick: [0, 1.5, 2, 3.5] },
  dark:     { prog: [[0, 'm'], [0, 'm'], [8, 'M'], [10, 'M']], hat: 8,  pad: 0.6, kick: [0, 2] },
  elegant:  { prog: [[0, 'M'], [4, 'm'], [5, 'M'], [7, 'M']], hat: 4,  pad: 0.7, kick: [0] },
  drive:    { prog: [[0, 'm'], [3, 'M'], [8, 'M'], [10, 'M']], hat: 16, pad: 0.4, kick: [0, 1, 2, 3] },
  festival: { prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], hat: 8,  pad: 0.5, kick: [0, 1, 2, 3] },
};
const hz = (semi) => 130.81 * Math.pow(2, semi / 12);   // C3 から

function renderCtx(ctx) {
  return new Promise((res, rej) => {
    ctx.oncomplete = (e) => res(e.renderedBuffer);
    try { const p = ctx.startRendering(); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); }
  });
}

// def = { tempo, key, mood } → Promise<AudioBuffer>(失敗なら null)
export async function renderBGM(def, opt) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) return null;
  const tempo = (def && def.tempo) || 104, key = NOTE[(def && def.key) || 'C'] || 0, M = MOODS[(def && def.mood) || 'light'] || MOODS.light;
  const beat = 60 / tempo, bar = beat * 4, bars = 8, loopLen = bar * bars;
  const ctx = new OAC(2, Math.ceil((loopLen + 0.5) * SR), SR);
  const out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(out);
  const noise = ctx.createBuffer(1, SR, SR); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const padOn = !(opt && opt.noPad);
  const tone = (t, type, f, dur, gain, dest, a) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + (a || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || comp); o.start(t); o.stop(t + dur + 0.02);
  };
  const padFilter = ctx.createBiquadFilter(); padFilter.type = 'lowpass'; padFilter.frequency.value = 800; padFilter.connect(comp);
  for (let b = 0; b < bars; b++) {
    const t0 = b * bar, [deg, q] = M.prog[b % M.prog.length];
    const root = key + deg, third = root + (q === 'm' ? 3 : 4), fifth = root + 7;
    // ベース(8分)
    for (let i = 0; i < 8; i++) { const f = hz(root - 12 + (i % 4 === 3 ? 7 : 0)); tone(t0 + i * beat / 2, 'triangle', f, beat * 0.45, 0.22); }
    // パッド(小節いっぱい)
    if (padOn) for (const s of [root, third, fifth]) { tone(t0, 'sawtooth', hz(s) * 1.003, bar * 0.98, 0.05 * M.pad, padFilter, 0.3); tone(t0, 'sawtooth', hz(s) * 0.997, bar * 0.98, 0.05 * M.pad, padFilter, 0.3); }
    // ハイハット
    for (let i = 0; i < M.hat; i++) {
      const t = t0 + i * bar / M.hat, s = ctx.createBufferSource(); s.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 8000;
      const g = ctx.createGain(); g.gain.setValueAtTime(i % 2 ? 0.05 : 0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      s.connect(f).connect(g).connect(comp); s.start(t, Math.random()); s.stop(t + 0.05);
    }
    // キック
    for (const k of M.kick) { const t = t0 + k * beat; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g).connect(comp); o.start(t); o.stop(t + 0.2); }
    // たまに メロディの一音(4小節ごと)
    if (b % 2 === 1) tone(t0 + beat * 2, 'triangle', hz(fifth + 12), beat * 1.2, 0.08, comp, 0.05);
  }
  try {
    const buf = await renderCtx(ctx);
    // ループのつなぎ: おわりの響きを 頭に重ねる
    const n = Math.floor(loopLen * SR), tail = buf.length - n;
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < tail; i++) d[i] += d[n + i]; }
    buf.loopLen = loopLen;
    return buf;
  } catch (e) { console.warn('BGM を作れなかった', e); return null; }
}
