'use strict';
/* オフラインでも遊べるようにする(ホーム画面に入れたあと、電波がなくても起動する)。
   ゲームの js・css・three.js と アイコン類を覚えておく。
   ゲームを直しただけなら VERSION は そのままでいい(開くたびに、まずネットで最新を取りにいくので)。
   FILES(覚えるファイル)を変えたときだけ VERSION を 1つ上げる(古い覚えを 一斉に捨てる)。 */
const VERSION = 'hakai-v4';
const FILES = ['./', 'index.html', 'install.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png', 'shots/1.jpg', 'shots/2.jpg', 'shots/3.jpg', 'shots/4.jpg',
  'css/style.css',
  'js/config.js', 'js/main.js', 'js/engine.js', 'js/input.js', 'js/parts.js', 'js/materials.js', 'js/world.js', 'js/damage.js', 'js/chain.js',
  'js/debris.js', 'js/fx.js', 'js/gun.js', 'js/audio.js', 'js/audio-sfx.js', 'js/audio-bgm.js', 'js/score.js', 'js/ui.js', 'js/records.js', 'js/fallback.js',
  'js/stages/index.js', 'js/stages/01-office.js', 'js/stages/02-dishes.js', 'js/stages/03-music.js', 'js/stages/04-tvwall.js', 'js/stages/05-warehouse.js', 'js/stages/06-bowling.js', 'js/stages/07-lobby.js', 'js/stages/08-museum.js', 'js/stages/09-showroom.js', 'js/stages/10-fireworks.js',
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
