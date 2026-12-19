#!/usr/bin/env python3
"""assets/sfx/*.mp3(イレブンラボの音)を 数字で確かめる。Mac では鳴らさない(ffmpeg で数字にするだけ)。

  source ~/.local/venvs/ryokoshi/bin/activate
  python3 tools/check_sfx.py

  表: 名前 / 長さ(秒) / ピーク(dB・0 で割れる) / 平均の大きさ RMS(dB) / 音の明るさ(重心 Hz) / 低い音の割合(200Hz 未満) / 判定
  判定: ピーク -0.3dB 以上 = 割れ、RMS -40dB 未満 = 小さすぎ、0.15秒未満 = 短すぎ
"""
import subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 22050


def load(p):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def main():
    files = sorted((ROOT / "assets" / "sfx").glob("*.mp3"))
    print(f"{'名前':18s} {'秒':>5s} {'ピーク':>7s} {'RMS':>7s} {'重心Hz':>7s} {'低音':>5s}  判定")
    bad, total = 0, 0
    for f in files:
        x = load(f); total += f.stat().st_size
        if len(x) == 0:
            print(f"{f.stem:18s} 読めない"); bad += 1; continue
        peak = 20 * np.log10(max(1e-9, float(np.max(np.abs(x)))))
        rms = 20 * np.log10(max(1e-9, float(np.sqrt(np.mean(x * x)))))
        sp = np.abs(np.fft.rfft(x * np.hanning(len(x)))); fr = np.fft.rfftfreq(len(x), 1 / SR)
        cen = float(np.sum(sp * fr) / max(1e-9, np.sum(sp)))
        low = float(np.sum(sp[fr < 200] ** 2) / max(1e-9, np.sum(sp ** 2)))
        dur = len(x) / SR
        flags = []
        if peak > -0.3: flags.append("割れ")
        if rms < -40: flags.append("小さすぎ")
        if dur < 0.15: flags.append("短すぎ")
        if flags: bad += 1
        print(f"{f.stem:18s} {dur:5.2f} {peak:7.1f} {rms:7.1f} {cen:7.0f} {low:5.2f}  {'○' if not flags else '× ' + ' '.join(flags)}")
    print(f"合計 {len(files)} 本 / {total / 1024:.0f} KB / 要確認 {bad}")


if __name__ == "__main__":
    main()
