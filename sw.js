'use strict';
/* オフラインでも遊べるようにする(ホーム画面に入れたあと、電波がなくても起動する)。
   ゲームの js・css・three.js と アイコン類を覚えておく。
   ゲームを直しただけなら VERSION は そのままでいい(開くたびに、まずネットで最新を取りにいくので)。
   FILES(覚えるファイル)を変えたときだけ VERSION を 1つ上げる(古い覚えを 一斉に捨てる)。 */
const VERSION = 'hakai-v7';
const FILES = ['./', 'index.html', 'install.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png', 'shots/1.jpg', 'shots/2.jpg', 'shots/3.jpg', 'shots/4.jpg',
  'css/style.css',
  'js/config.js', 'js/main.js', 'js/engine.js', 'js/input.js', 'js/parts.js', 'js/materials.js', 'js/world.js', 'js/damage.js', 'js/chain.js',
  'js/debris.js', 'js/fx.js', 'js/gun.js', 'js/audio.js', 'js/audio-sfx.js', 'js/audio-bgm.js', 'js/score.js', 'js/ui.js', 'js/records.js', 'js/fallback.js',
  'js/stages/index.js', 'js/stages/01-office.js', 'js/stages/02-dishes.js', 'js/stages/03-music.js', 'js/stages/04-tvwall.js', 'js/stages/05-warehouse.js', 'js/stages/06-bowling.js', 'js/stages/07-lobby.js', 'js/stages/08-museum.js', 'js/stages/09-showroom.js', 'js/stages/10-fireworks.js',
  'js/game2.js', 'js/v2/chunks.js', 'js/v2/dust.js', 'js/v2/kit.js', 'js/v2/look.js', 'js/v2/sound.js',
  'js/stages2/01-office.js', 'js/stages2/02-bar.js', 'js/stages2/03-denki.js', 'js/stages2/04-souko.js', 'js/stages2/05-hotel.js', 'js/stages2/06-museum.js', 'js/stages2/07-live.js', 'js/stages2/08-bowling.js', 'js/stages2/09-cars.js', 'js/stages2/10-palace.js', 'js/stages2/index.js',
  'assets/sfx/aquarium_1.mp3', 'assets/sfx/barrel_1.mp3', 'assets/sfx/barrel_2.mp3', 'assets/sfx/barrel_burst_1.mp3', 'assets/sfx/barrel_burst_2.mp3', 'assets/sfx/bottle_break_1.mp3', 'assets/sfx/bottle_break_2.mp3', 'assets/sfx/bottle_break_3.mp3', 'assets/sfx/car_alarm_1.mp3', 'assets/sfx/car_crush_1.mp3', 'assets/sfx/car_crush_2.mp3', 'assets/sfx/car_glass_1.mp3', 'assets/sfx/car_glass_2.mp3', 'assets/sfx/car_panel_1.mp3', 'assets/sfx/car_panel_2.mp3', 'assets/sfx/car_panel_3.mp3', 'assets/sfx/casing_1.mp3', 'assets/sfx/casing_2.mp3', 'assets/sfx/casing_3.mp3', 'assets/sfx/ceiling_fall_1.mp3', 'assets/sfx/ceiling_fall_2.mp3', 'assets/sfx/ceramic_break_1.mp3', 'assets/sfx/ceramic_break_2.mp3', 'assets/sfx/chandelier_1.mp3', 'assets/sfx/chandelier_2.mp3', 'assets/sfx/clear_sting_1.mp3', 'assets/sfx/clear_sting_2.mp3', 'assets/sfx/combo_chime_1.mp3', 'assets/sfx/combo_chime_2.mp3', 'assets/sfx/concrete_1.mp3', 'assets/sfx/concrete_2.mp3', 'assets/sfx/concrete_3.mp3', 'assets/sfx/concrete_4.mp3', 'assets/sfx/concrete_5.mp3', 'assets/sfx/crumble_1.mp3', 'assets/sfx/crumble_2.mp3', 'assets/sfx/crumble_3.mp3', 'assets/sfx/crumble_4.mp3', 'assets/sfx/debris_1.mp3', 'assets/sfx/debris_2.mp3', 'assets/sfx/debris_3.mp3', 'assets/sfx/debris_big_1.mp3', 'assets/sfx/debris_big_2.mp3', 'assets/sfx/drums_1.mp3', 'assets/sfx/electric_big_1.mp3', 'assets/sfx/explosion_1.mp3', 'assets/sfx/explosion_2.mp3', 'assets/sfx/glass_big_1.mp3', 'assets/sfx/glass_big_2.mp3', 'assets/sfx/glass_big_3.mp3', 'assets/sfx/glass_fine_1.mp3', 'assets/sfx/glass_fine_2.mp3', 'assets/sfx/glass_fine_3.mp3', 'assets/sfx/glass_rain_1.mp3', 'assets/sfx/glass_rain_2.mp3', 'assets/sfx/glass_small_1.mp3', 'assets/sfx/glass_small_2.mp3', 'assets/sfx/gold_clang_1.mp3', 'assets/sfx/heavy_land_1.mp3', 'assets/sfx/heavy_land_2.mp3', 'assets/sfx/heavy_land_3.mp3', 'assets/sfx/impact_1.mp3', 'assets/sfx/impact_2.mp3', 'assets/sfx/impact_3.mp3', 'assets/sfx/impact_big_1.mp3', 'assets/sfx/impact_big_2.mp3', 'assets/sfx/impact_big_3.mp3', 'assets/sfx/karaoke_die_1.mp3', 'assets/sfx/marble_crack_1.mp3', 'assets/sfx/marble_crack_2.mp3', 'assets/sfx/mega_collapse_1.mp3', 'assets/sfx/mega_collapse_2.mp3', 'assets/sfx/metal_1.mp3', 'assets/sfx/metal_2.mp3', 'assets/sfx/metal_3.mp3', 'assets/sfx/metal_crush_1.mp3', 'assets/sfx/metal_crush_2.mp3', 'assets/sfx/neon_1.mp3', 'assets/sfx/paper_1.mp3', 'assets/sfx/piano_1.mp3', 'assets/sfx/pillar_crack_1.mp3', 'assets/sfx/pillar_crack_2.mp3', 'assets/sfx/pins_1.mp3', 'assets/sfx/pins_2.mp3', 'assets/sfx/plastic_1.mp3', 'assets/sfx/plastic_2.mp3', 'assets/sfx/rack_fall_1.mp3', 'assets/sfx/room_collapse_1.mp3', 'assets/sfx/room_collapse_2.mp3', 'assets/sfx/rubble_trickle_1.mp3', 'assets/sfx/rubble_trickle_2.mp3', 'assets/sfx/rumble_1.mp3', 'assets/sfx/rumble_2.mp3', 'assets/sfx/safe_clang_1.mp3', 'assets/sfx/safe_clang_2.mp3', 'assets/sfx/safe_clang_3.mp3', 'assets/sfx/server_spark_1.mp3', 'assets/sfx/server_spark_2.mp3', 'assets/sfx/shards_1.mp3', 'assets/sfx/shards_2.mp3', 'assets/sfx/shot_1.mp3', 'assets/sfx/shot_2.mp3', 'assets/sfx/shot_3.mp3', 'assets/sfx/shot_heavy_1.mp3', 'assets/sfx/shot_heavy_2.mp3', 'assets/sfx/shot_heavy_3.mp3', 'assets/sfx/slow_in_1.mp3', 'assets/sfx/slow_in_2.mp3', 'assets/sfx/slow_out_1.mp3', 'assets/sfx/slow_out_2.mp3', 'assets/sfx/soft_1.mp3', 'assets/sfx/speaker_blow_1.mp3', 'assets/sfx/target_down_1.mp3', 'assets/sfx/target_down_2.mp3', 'assets/sfx/tire_bounce_1.mp3', 'assets/sfx/tv_break_1.mp3', 'assets/sfx/tv_break_2.mp3', 'assets/sfx/wall_burst_1.mp3', 'assets/sfx/wall_burst_2.mp3', 'assets/sfx/wood_1.mp3', 'assets/sfx/wood_2.mp3', 'assets/sfx/wood_3.mp3', 'assets/sfx/zap_1.mp3', 'assets/sfx/zap_2.mp3',
  'vendor/three/build/three.module.js', 'vendor/three/build/three.core.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

/* 開くときは まずネットで最新を取りにいく。つながらなければ 覚えているものを出す。 */
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
  );
});
