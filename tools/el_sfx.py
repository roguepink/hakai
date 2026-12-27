#!/usr/bin/env python3
"""イレブンラボの効果音(Sound Effects API)で 本物らしい音を作り、assets/sfx/<名前>_<番号>.mp3 に入れる。

  python3 tools/el_sfx.py [--only shot,glass_big] [--dry] [--limit 3000]

  - 鍵は ~/.config/elevenlabs/api_key.txt から読む(表示しない・ログに出さない・リポジトリに入れない)。
  - 1回ごとに ~/.claude/scripts/hito-pace.py --wait を先に走らせる。
  - 1回ごとに 前後の残りを API で確かめて、使った量を _check/el_sfx_log.tsv と ~/.claude/credit-log.md に書く。
  - すでにある音は作らない(作り直すときはファイルを消す)。
  - 書き出しは mono・96kbps の mp3(ffmpeg)。前後の無音を切って、終わりを少しフェード。
  ※ Mac で再生はしない。
"""
import argparse, datetime, json, os, subprocess, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "sfx"
RAW = ROOT / "_check" / "el_raw"
LOG = ROOT / "_check" / "el_sfx_log.tsv"
NV = ", no voice, no people, no music"

# 名前: (説明, 秒, 何種類)
SOUNDS = {
    # --- 2026-12-20 エリア制・車・細かいガラス ---
    "barrel_burst": ("a big wooden wine barrel bursting apart, wooden staves cracking and iron hoops clattering and ringing on the floor" + NV, 1.6, 2),
    "karaoke_die": ("karaoke machine smashed, electric sparks crackle and buzz, the speaker hums and the electronics power down with a falling whine" + NV, 1.8, 1),
    "room_collapse": ("an entire room collapsing at once, ceiling and walls caving in with a long thunderous rumble of falling concrete and debris" + NV, 3.0, 2),
    "wall_burst": ("an interior wall bursting open in a huge explosion of bricks and plaster, deep boom then rubble crashing down" + NV, 2.2, 2),
    "safe_clang": ("heavy steel bank safe struck hard, deep dull metallic clang with ringing resonance" + NV, 1.0, 3),
    "server_spark": ("server rack smashed, electrical sparks crackling and buzzing with small metal parts falling" + NV, 1.4, 2),
    "car_panel": ("car door panel and bumper ripped off a car, sheet metal tearing and plastic cracking then hitting the floor" + NV, 1.3, 3),
    "car_glass": ("car windshield shattering, laminated safety glass crunching and tempered side window bursting into tiny cubes" + NV, 1.6, 2),
    "tire_bounce": ("a loose car tire with rim bouncing and rolling on a concrete showroom floor" + NV, 1.6, 1),
    "glass_fine": ("tempered glass panel exploding into thousands of tiny crystal pieces, long bright sparkling tinkle" + NV, 2.2, 3),
    "aquarium": ("glass aquarium smashed, glass breaking and a big splash of water pouring onto the floor" + NV, 2.0, 1),
    "shot":       ("single powerful rifle gunshot fired indoors in an office, sharp heavy crack with short room reverb tail" + NV, 1.0, 3),
    "glass_big":  ("large office window pane shattering, big sheet of glass explodes, bright crash with many tinkling shards falling" + NV, 2.0, 3),
    "glass_small":("small glass breaking, a fluorescent tube or monitor glass popping and shattering, short" + NV, 0.8, 2),
    "shards":     ("small glass shards and tiny debris scattering and tinkling on a hard floor" + NV, 1.5, 2),
    "wood":       ("wooden office desk splintering and cracking apart, wood snapping with splinters" + NV, 1.0, 3),
    "metal":      ("steel filing cabinet hit hard and crumpling, heavy sheet metal clang and bend" + NV, 1.0, 3),
    "concrete":   ("chunk of concrete wall blasted apart, heavy crunch of breaking concrete and plaster with debris falling" + NV, 1.2, 5),
    "crumble":    ("heavy concrete ceiling collapsing in a building, deep rumbling crash with rubble cascading down, low thunderous" + NV, 3.0, 4),
    "heavy_land": ("heavy concrete block falling and slamming onto a floor, deep thud with small debris" + NV, 1.0, 3),
    "debris":     ("small rubble and debris pieces scattering and bouncing on a floor, pebbles rattling" + NV, 1.2, 3),
    "zap":        ("electrical short circuit spark, crackling electric zap and fizz of a broken computer monitor" + NV, 0.8, 2),
    "plastic":    ("hard plastic computer case cracking and shattering" + NV, 0.7, 2),
    "car_crush":  ("car body being smashed and crushed, heavy metal crunch with car glass breaking" + NV, 2.0, 2),
    "ceiling_fall": ("large section of concrete ceiling breaking loose and crashing down onto an office floor, massive impact with dust and debris" + NV, 2.5, 2),
    "pillar_crack": ("thick concrete pillar cracking and snapping, deep structural crack with crumbling chunks" + NV, 1.5, 2),
    "rubble_trickle": ("dust and small rubble trickling and settling after a building collapse, gentle pebbles falling" + NV, 2.5, 2),
    "paper": ("stack of office papers bursting apart, paper flutter and rustle" + NV, 1.0, 1),
    "soft": ("dull thump hitting an upholstered office chair cushion, fabric tearing" + NV, 0.6, 1),
    "electric_big": ("large electrical arc and sparks bursting from a broken server rack, buzzing crackle" + NV, 1.5, 1),
    "car_alarm":  ("car alarm siren beeping loudly, electronic alarm sound only" + NV, 3.0, 1),
    # ---- 2面目〜10面目(2026-12-20 追加) ----
    "bottle_break": ("glass liquor bottle smashed by a bullet, thick glass bottle exploding with liquid splash and shards" + NV, 1.0, 3),
    "ceramic_break": ("porcelain vase shattering on impact, bright ceramic crack and pieces scattering" + NV, 1.0, 2),
    "marble_crack": ("polished marble column chunk blasted, hard stone crack and heavy marble pieces falling" + NV, 1.2, 2),
    "tv_break": ("flat screen television hit and breaking, glass panel crack with electric pop and buzzing" + NV, 1.2, 2),
    "chandelier": ("huge crystal chandelier falling and crashing onto a floor, hundreds of crystal pieces shattering and tinkling" + NV, 3.0, 2),
    "neon": ("neon tube sign shot and popping, glass tube burst with electric buzz fading out" + NV, 1.0, 1),
    "pins": ("bowling pins being smashed and scattering, hollow wooden pins clattering on a lane" + NV, 1.5, 2),
    "piano": ("grand piano body being smashed, wooden case splintering with piano strings twanging and ringing dissonantly" + NV, 2.0, 1),
    "drums": ("drum kit being knocked over, cymbals crashing and drums tumbling" + NV, 1.5, 1),
    "rack_fall": ("tall steel warehouse shelving rack collapsing, metal frames buckling and crashing down with boxes" + NV, 2.5, 1),
    "barrel": ("empty steel oil drum barrel hit hard, hollow metallic boom and dent" + NV, 1.0, 2),
    "gold_clang": ("heavy golden ornament hit, bright resonant metallic clang with ringing" + NV, 1.2, 1),
    "speaker_blow": ("large loudspeaker being smashed, cone ripping with a deep electric thump and crackle" + NV, 1.0, 1),
    # ---- 2026-12-27 爽快感を上げる(重ねる音・大物・スロー・合図) ----
    "shot_heavy": ("powerful heavy gunshot, punchy deep bass thump with a sharp crack, very short tight tail, action game weapon fire" + NV, 0.7, 3),
    "impact": ("bullet impact hitting a plaster wall, punchy thick thwack with a crunchy debris burst, short and tight" + NV, 0.6, 3),
    "impact_big": ("massive powerful impact hit, deep boom punch with a crunchy debris explosion, cinematic hit, short" + NV, 1.2, 3),
    "explosion": ("huge explosion indoors, deep powerful boom followed by a long low rumbling tail and debris falling" + NV, 3.0, 2),
    "rumble": ("deep low ground rumble and shaking of a building, low frequency earthquake roar fading out" + NV, 2.5, 2),
    "glass_rain": ("an entire glass wall shattering all at once, huge crash then a shower of glass shards raining down onto the floor" + NV, 2.5, 2),
    "mega_collapse": ("a whole building floor collapsing, massive thunderous crash of concrete, steel beams groaning and a debris avalanche, huge and deep" + NV, 3.0, 2),
    "metal_crush": ("heavy steel being crushed and twisted, deep metal groan and crunch, crumpling sheet metal impact" + NV, 1.5, 2),
    "slow_in": ("cinematic slow motion effect, deep bass whoosh dropping down in pitch, time slowing down" + NV, 1.2, 2),
    "slow_out": ("cinematic reverse whoosh rising up quickly, time speeding back up, swoosh" + NV, 0.8, 2),
    "combo_chime": ("single bright crystal chime hit, short sparkling bell ping, video game reward sound effect, one note only, no voice, no people", 0.6, 2),
    "clear_sting": ("triumphant short victory stinger, big brass hit with a cymbal crash and sparkling shimmer, video game stage clear sound effect, no voice, no people, no singing", 2.0, 2),
    "target_down": ("powerful reward impact, deep boom hit with a bright metallic shimmer and sparkle, satisfying success hit sound effect, no voice, no people", 1.5, 2),
    "debris_big": ("heavy concrete chunks and rubble raining down hard onto a floor, many heavy pieces crashing" + NV, 2.0, 2),
    "casing": ("brass bullet shell casings dropping and tinkling on a hard floor, small metallic bounces" + NV, 0.6, 3),
}


def retry(fn, *a):
    import time, urllib.error
    for k in range(6):
        try:
            return fn(*a)
        except urllib.error.HTTPError as e:
            if e.code != 429 or k == 5:
                raise
            print("混んでいるので待つ(429)", 15 * (k + 1), "秒"); sys.stdout.flush(); time.sleep(15 * (k + 1))


def finish(raw, dst, dur):
    """前の無音を切る・大きさをそろえる(割れないように 上限 -1.5dB)・mono 96kbps 44.1kHz・終わり 0.08秒フェード"""
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af",
                    f"silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-17:TP=-1.5:LRA=11,alimiter=limit=0.6:level=false:attack=0.5:release=40,afade=t=out:st={max(0.1, dur - 0.08)}:d=0.08",
                    "-ac", "1", "-ar", "44100", "-b:a", "96k", str(dst)], check=True)


def key():
    return Path(os.path.expanduser("~/.config/elevenlabs/api_key.txt")).read_text().strip()


def remaining(k):
    r = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": k})
    d = json.load(urllib.request.urlopen(r, timeout=30))
    return d["character_limit"] - d["character_count"]


def generate(k, text, dur):
    body = json.dumps({"text": text, "duration_seconds": dur, "prompt_influence": 0.5}).encode()
    r = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation", data=body, method="POST",
                               headers={"xi-api-key": k, "Content-Type": "application/json", "Accept": "audio/mpeg"})
    return urllib.request.urlopen(r, timeout=120).read()


def credit_log(text, used, left):
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    line = f"| {now} | ElevenLabs | hakai 効果音 {text} | {used}(見込み・残高は後で確定) | {left:,}(直後の API の値・仮) | hakai |\n"
    with open(os.path.expanduser("~/.claude/credit-log.md"), "a") as f:
        f.write(line)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="")
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--refinish", action="store_true", help="作り直さずに、_check/el_raw の元から 書き出しだけやり直す(クレジットを使わない)")
    ap.add_argument("--limit", type=int, default=3000, help="この実行で使ってよいクレジットの上限")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True); RAW.mkdir(parents=True, exist_ok=True)
    only = [s for s in a.only.split(",") if s]
    if a.refinish:
        for name, (text, dur, n) in SOUNDS.items():
            for v in range(1, n + 1):
                raw = RAW / f"{name}_{v}.mp3"
                if raw.exists():
                    finish(raw, OUT / f"{name}_{v}.mp3", dur)
        print("書き出しをやり直した"); return
    k = key()
    left0 = retry(remaining, k)
    print("開始の残り:", left0)
    spent = 0
    for name, (text, dur, n) in SOUNDS.items():
        if only and name not in only:
            continue
        for v in range(1, n + 1):
            dst = OUT / f"{name}_{v}.mp3"
            if dst.exists():
                continue
            if a.dry:
                print("作る予定:", dst.name, dur, "秒"); continue
            if spent + dur * 40 > a.limit:
                print("上限に近いので止める:", spent); break
            subprocess.run([sys.executable, os.path.expanduser("~/.claude/scripts/hito-pace.py"), "--wait"], check=False)
            before = retry(remaining, k)
            data = retry(generate, k, text, dur)
            after = retry(remaining, k)
            used = before - after if before - after > 0 else int(round(dur * 40))   # 残高はすぐ変わらないので 見込み(1秒 40)
            spent += used
            raw = RAW / f"{name}_{v}.mp3"; raw.write_bytes(data)
            finish(raw, dst, dur)
            with open(LOG, "a") as f:
                f.write(f"{datetime.datetime.now():%Y-%m-%d %H:%M:%S}\t{dst.name}\t{dur}\t{used}\t{after}\n")
            credit_log(f"{dst.name}({dur}秒)", used, after)
            print(f"{dst.name}: {used} クレジット / 残り {after} / この実行で {spent}")
    print("終わりの残り:", retry(remaining, k), " この実行で使った:", spent)


if __name__ == "__main__":
    main()
