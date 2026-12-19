#!/usr/bin/env python3
"""効果音(js/audio-sfx.js)を OfflineAudioContext で wav に書き出して、長さとピークを数字で確かめる(設計書 5-4)。
Mac では音を鳴らさない(画面なしの Chrome の中で計算だけ)。

  source ~/.local/venvs/ryokoshi/bin/activate
  python3 tools/render_sfx.py [--out _check/sfx] [--only glass,wood]

  - wav は <out>-<名前>.wav(Git に入れない _check/ の下)
  - 表: 名前 / 設計の長さ / 実際に鳴っている長さ / ピーク(1.0 で割れる)/ 判定
"""
import argparse, base64, functools, http.server, socketserver, threading, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="_check/sfx")
    ap.add_argument("--only", default="")
    a = ap.parse_args()
    from playwright.sync_api import sync_playwright

    out = ROOT / a.out
    out.parent.mkdir(parents=True, exist_ok=True)
    handler = functools.partial(NoCache, directory=str(ROOT))
    socketserver.TCPServer.allow_reuse_address = True
    rows, errors = [], []
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as srv:
        port = srv.server_address[1]
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path=CHROME, headless=True, args=["--mute-audio", "--autoplay-policy=no-user-gesture-required"])
            page = br.new_page()
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.goto(f"http://127.0.0.1:{port}/tools/sfx_render.html")
            page.wait_for_function("window.__sfxReady === true", timeout=15000)
            names = page.evaluate("window.__sfxNames")
            only = [s for s in a.only.split(",") if s]
            for name in names:
                if only and name not in only:
                    continue
                try:
                    r = page.evaluate("(n) => window.__renderSfx(n)", name)
                except Exception as e:  # noqa: BLE001
                    errors.append(f"{name}: {e}")
                    continue
                pcm = base64.b64decode(r["b64"])
                with wave.open(str(Path(f"{out}-{name}.wav")), "wb") as w:
                    w.setnchannels(1); w.setsampwidth(2); w.setframerate(r["sr"]); w.writeframes(pcm)
                rows.append(r)
            br.close()
        srv.shutdown()
    print(f"{'音':12s} {'設計(秒)':>8s} {'実際(秒)':>8s} {'ピーク':>6s}  判定")
    bad = 0
    for r in rows:
        flags = []
        if r["peak"] >= 0.99:
            flags.append("割れ")
        if r["peak"] < 0.02:
            flags.append("無音?")
        if r["length"] > r["declared"] * 1.6 + 0.15:
            flags.append("長すぎ")
        if flags:
            bad += 1
        print(f"{r['name']:12s} {r['declared']:8.2f} {r['length']:8.2f} {r['peak']:6.2f}  {'○' if not flags else '× ' + ' '.join(flags)}")
    print(f"合計 {len(rows)} 音 / 要確認 {bad} / エラー {len(errors)}")
    for e in errors[:20]:
        print("  ", e[:300])


if __name__ == "__main__":
    main()
