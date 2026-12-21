// 記録(localStorage・設計書 9-4)。読めない・書けないときは何もしないで続ける。
import { CONFIG } from './config.js';
const K = CONFIG.KEYS;

function get(key, fallback) {
  try { const v = localStorage.getItem(key); return v == null ? fallback : v; } catch (e) { return fallback; }
}
function set(key, v) { try { localStorage.setItem(key, String(v)); } catch (e) {} }
function getJSON(key) { try { return JSON.parse(get(key, '{}')) || {}; } catch (e) { return {}; } }

export const Records = {
  best(id) { return +getJSON(K.best)[id] || 0; },
  stars(id) { return +getJSON(K.stars)[id] || 0; },
  allBest() { return getJSON(K.best); },
  allStars() { return getJSON(K.stars); },
  // 結果を保存。返り値: { newBest }
  save(id, score, stars) {
    const b = getJSON(K.best), s = getJSON(K.stars);
    const newBest = score > (+b[id] || 0);
    if (newBest) { b[id] = score; set(K.best, JSON.stringify(b)); }
    if (stars > (+s[id] || 0)) { s[id] = stars; set(K.stars, JSON.stringify(s)); }
    return { newBest };
  },
  // クリアタイム(秒・小さいほど よい)
  bestTime(id) { return +getJSON('hakai-time')[id] || 0; },
  saveTime(id, t) { const m = getJSON('hakai-time'); m[id] = t; set('hakai-time', JSON.stringify(m)); },
  opened() { return Math.max(1, +get(K.opened, '1') || 1); },
  open(n) { if (n > this.opened()) set(K.opened, n); },
  last() { return +get(K.last, '0') || 0; },
  setLast(n) { set(K.last, n); },
  sound() { return get(K.sound, 'on') !== 'off'; },
  setSound(on) { set(K.sound, on ? 'on' : 'off'); },
  shake() { return get(K.shake, 'normal'); },
  setShake(v) { set(K.shake, v); },
  quality() { return get(K.quality, 'auto'); },
  setQuality(v) { set(K.quality, v); },
  hintShown() { return get(K.hint, '') === '1'; },
  setHintShown() { set(K.hint, '1'); },
};
