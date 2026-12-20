# 面の作り方(v2・作る係むけ)

ノブさんの頼み(2026-12-20): 「10ステージまで一気に。1個1個の面をちゃんと作りこんで。手抜きはダメ」。
1面「月曜のオフィス」が手本(js/stages2/01-office.js・js/v2/kit.js)。これと同じ密度・作りこみで作る。

## 決まり(必ず守る)
- **人・生き物は出さない**(人形・マネキン・よろい・動物の像も×。抽象的な彫刻・つぼ・額の中の色の模様は○)。食べ物は少なめ(バーのびん・グラスは○、料理は×)。グロなし。
- **実在の商品名・ロゴ・ブランド・車種の形のまね・有名な絵や彫刻のまねは×**(車は「どこかで見たことのある形」でない、オリジナルの高級車らしい形)。
- **Mac で音を鳴らさない**(試しは tools/playtest.py。headless・音なし)。画面をつけない。
- 1つの面で触るのは **自分の面のファイル(js/stages2/NN-xxx.js)だけ**。共通のファイル(kit.js・chunks.js・game2.js など)は**変えない**。足りない物はその面のファイルの `props` に書く。共通で直したい所があれば、報告に書く。
- git の commit・push はしない(まとめて行う)。

## 面のファイル
```js
export default {
  id, no, title, sub, color, time: 60,
  hp: 1.06,              // 固さの倍率(決めてある。変えない)
  backdrop: 'night',     // 窓の外: night / dusk / day / dark
  camera: { pos, look, fov },     // カメラは 1.5〜1.7m の高さ、部屋の手前から奥を見る
  light: { sky, ground, skyPower, sunPower, bg, points: [2つまで {pos,color,power,distance}] },
  spot: { pos, target, power, angle },   // 影を出す明かり(1つ)
  blast: 0.52,           // 1発で削る半径
  bgm: { tempo, key, mood },   // mood: light / groove / dark / elegant / drive / festival
  room: { … },           // 下の「部屋」
  props: { 名前(K, P, o) { … } },   // その面だけの物
  items: [[種類, x, z, 向き(0〜3), {オプション}], …],
};
```

## 部屋(room)
- 範囲: **x -7.5〜7.5・z -17〜3.5 の中**(床の升目の範囲。はみ出すと落ちた物が床で止まらない)。高さ h は 3〜6m くらいまで。
- オプション: `x0 x1 zf zb h wall wallMat windowsL windowsR windowsB winY glass floor:{mat,colors:[…],tile} pillarX pillarZ pillarMat pillarColor pillarSize beamColor ceilColor ceilMat baseColor lamps:'panel'|'none' lampColor lampX lampZ`
- 柱(pillarX × pillarZ)が大梁と天井を支える。**柱を壊すと上が落ちる**のがこのゲームのいちばんの見せ場。どの面にも柱か、崩れる大きな物を入れる。
- 照明を全部壊したときの暗さの下限は、面の `minLight`(0〜1・ふつう 0.25)。暗い面は 0.45 くらいにする。
- 天井の照明を自分で作る(シャンデリアなど)なら `lamps: 'none'` にして props で作る。照明は `K.body('名前', { stick: true, lamp: true })` で、材料 'lamp' を入れる(壊すと部屋が暗くなる)。

## 物の作り方(props)
- `const B = K.body('名前', { … })` で1つの物。`P.b(B, cx, y0, cz, w, h, d, 材料, 色, 切る大きさ)` で箱を置く(cx,cz は物の中心からの位置、y0 は下の高さ)。
- 切る大きさ(cell)が小さいほど 細かく壊れるが、かたまりが増えて重くなる。大きな物は 0.2〜0.4m、細かい物は 1(切らない)。
- body の印:
  - `stick: true` 触れていれば支えになる(壁の物・天井からつるす物)
  - `shatter: true` 当たると全部いっぺんに割れる(ガラスの板・ショーケースのガラス)
  - `cnt: false` 「壊した割合」に数えない(床など)
  - `snd: '音'` 当たるたびに鳴る音、`once: '音'` 最初の1回だけ(車の警報)、`landSnd: '音'` 落ちて床に当たったとき1回(シャンデリア)
- **props の物の名前の頭に、その面の印をつける**(例 `bar_shelf`)。面を切りかえると前の面の物は消えるが、同じ面の中で共通の物と同じ名前にすると上書きになる。
- **うすい部品・細い部品は、ほかの部品と 0.012m 以上 重ねる**(下の部品の切れ目にまたがると「触れていない」判定で浮く)。
- **物は必ず何かの上に乗せる**(床か、ほかの物の上にぴったり)。浮いていると最初の1発でまとめて落ちる。確かめ方: `World.initLoose` が 0 になること(下の試し方)。
- 形は「箱を組み合わせて 本物らしく」。1面の机・いす・自販機・コピー機のように、細かい部分(取っ手・脚・画面・ボタン・ふち)まで作る。ただし1つの面のかたまりの数は **4,000〜6,500 くらいまで**(重くなるので)。

## 材料
plaster(しっくい) concrete stone(石・レンガ) marble(大理石・つや) ceil wood metal chrome(ぴかぴかの金属) gold(金・色は 0xd4a640 など) paint(車などの つやのある塗装) plastic rubber fabric paper carpet glass(すける) bottle(びん・色つきガラス) ceramic(陶器) lamp(光る照明) screen(画面・光る) led neon(光る)

## 使える音(assets/sfx)
shot glass_big glass_small shards wood metal concrete crumble heavy_land debris zap plastic car_crush car_alarm ceiling_fall pillar_crack rubble_trickle paper soft electric_big bottle_break ceramic_break marble_crack tv_break chandelier neon pins piano drums rack_fall barrel gold_clang speaker_blow
(材料ごとの音は自動。特別な物には body に snd / once / landSnd をつける)

## 試し方(音なし・画面なし)
```bash
cd ~/claude-work/hakai && source ~/.local/venvs/ryokoshi/bin/activate
# 1分 自動で撃たせて、数字と写真(--at の秒で)。stage=N で面を選ぶ
python3 tools/playtest.py --hash "play&auto&rate=3.5&stage=2" --secs 64 --out shots/s2 --at "4,30,55" --names "start,30s,55s" \
  --eval 'JSON.stringify({loose:__game.World.initLoose, names:__game.World.initLooseNames, n:__game.World.N, ratio:__game.World.ratio(), misses:__game.Game.misses})'
# 写真だけ(撃たない): --hash "play&stage=2" --secs 6 --at "5" --names start
```
合格の目安:
- `loose` が 0(浮いている物なし)、エラー 0、fps が 60 近く、drawCalls 30 以下。
- 自動 3.5発/秒で 1分 → 壊した割合 **30〜45%**、大きな崩れ(「くずれた!」)が 1分に 2回以上。空振り 0。
- 写真を**自分の目で見て**: はじめの絵がきれいで「すごい物が目の前にある」と分かる、だんだんボロボロになる。暗すぎ・まぶしすぎ・物が重なっている・浮いている、がない。
- 写真は数枚だけ(何十枚も撮らない)。

## エリア制(2026-12-20〜 すべての面をこの形にする)

ノブさんの言葉:「全部同じような面に見える」「壊したら裏にもう1つ部屋がある、右を向くとそこにもある、全部終わったらクリア」「もう少し丈夫に・ギリギリ感」「最初の絵(壊す前)を細かく丁寧に。粗さがあると面白さが全部なくなる。壊れたあとはぐちゃぐちゃでよい。ガラスが割れる所は細かく」。

- 面のファイルは `room` と `items` の代わりに **`areas: [ … ]`** を書く(見本は `js/stages2/01-office.js`)。エリアは 2〜4つ。
- エリア1つの中身:
  - `time`(秒)。1つ目は始まりの持ち時間、2つ目からはクリアしたときに足される時間。
  - `goal: { pct, text, target }`。pct は何割こわすか(0.22〜0.35)、target は ▼の物の短い呼び名(例: '金庫')。
  - **クリアの決まり(2026-12-21 ノブさん「全部壊さなくていい」)**: そのエリアで画面に見えている物の **8割** をこわし、▼の物を全部こわせば次へ進む。数字は js/game2.js の `CLEAR_ITEMS` 1か所で変える。画面の「のこりN個」も この8割に合わせた数。物の数え方は、物1つ(items の1行)を1個。弾がとどかない・画面の外の物は数えない(`free: true` で最初から数えない物にもできる)。
  - `camera: { pos, look }` は2つ目から。`spot: { pos, target, power }`、`hint` は着いたときの一言、`moveTime` は動く秒数。
  - `room`: 部屋。kit の room と同じ書き方で、世界の座標で書く。となりのエリアとの境目の壁は `skip: ['B']`(奥)・`['L']`・`['R']` で作らない。
  - `wall: { x, z, rot, w, h, color }`: 前のエリアとの間の壁。クリアすると はじけ飛ぶ。上には天井を支える はりが残る。`rot: 1` で奥にのびる壁(右や左を向く場合)。
  - `items`: いつもの物。`{ target: 0.5 }` をつけると **ねらう物(▼)**。その物のかたまりを5割こわすとOK。1エリアに 1〜3個。
- 進み方を面ごとに変える: 前へ(奥の壁がはじける)/右を向く/ふり返る(カメラが後ろを向く)/上へ・下へ(階段・吹き抜け)/横へ移る など。同じ並びにしない。
- ねらう物は、カメラから画面のまん中寄りに見える所に置く(スマホは縦長で横が狭い)。
- 世界の広さ: x −26〜26・z −46〜10 の中に収める。
- 時間の目安(2026-12-21 見直し・「気持ちよく進めるほうを優先」): 自動の試し `#play&auto&aim=0.6&rate=2` で、全部クリアして残り 5〜20秒。`aim=0.4` でも だいたい最後まで行ける。★3 は残り `starTime` 秒(面に書く・10〜14)。
- 確かめ: `#play&auto&rate=4.5&stage=N&noinstall`。途中のエリアから見るなら `&area=2`。浮いた物 0(initLoose)・エラー 0。
- 最初の絵の作りこみ: かたまりを細かく、継ぎ目・段・色の差・小さい部品(取っ手・名札・明かり・配線)を入れる。ガラスは `shatter: true` で cell を 0.1 前後と小さく。
- 物ごとの音: `K.body(名前, { snd: '…' })`(当たるたび)・`once: '…'`(最初の1回)。使える音は js/v2/sound.js の LIST(wall_burst, safe_clang, server_spark, car_panel, car_glass, tire_bounce, glass_fine, aquarium など)。足りない音は 頼めば イレブンラボで作る。
