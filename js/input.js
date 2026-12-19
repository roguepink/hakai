// 入力(設計書 1-2): 指ごとに追う。タップ = pointerdown の瞬間に1発。なぞり = 80ms か 24px ごとに1発。
//   上の帯(論理 80px)と右上のボタンは撃たない。全体で 1秒 20発まで。
import { CONFIG } from './config.js';

export const Input = {
  onShot: null,        // (cssX, cssY) → void
  enabled: false,
  s: 1,                // 拡大率(Engine.s)
  deadTop: 80,         // 論理 px
  _fingers: new Map(),
  _lastShot: -1,
  _times: [],
  isDead: null,        // (cssX, cssY) → true なら撃たない(UI の上)

  init(el) {
    const down = (e) => {
      if (!this.enabled) return;
      if (e.button != null && e.button !== 0) return;
      const x = e.clientX, y = e.clientY;
      if (this.isDead && this.isDead(x, y)) return;
      this._fingers.set(e.pointerId, { x, y, t: performance.now(), lx: x, ly: y });
      this._fire(x, y);
      e.preventDefault();
    };
    const move = (e) => {
      if (!this.enabled) return;
      const f = this._fingers.get(e.pointerId);
      if (!f) return;
      const x = e.clientX, y = e.clientY, now = performance.now();
      const dx = x - f.lx, dy = y - f.ly, dist = Math.sqrt(dx * dx + dy * dy);
      const moved = dist >= 2;
      if (!moved) return;                      // 止まった指からは撃たない
      f.x = x; f.y = y;
      const gapPx = CONFIG.SWIPE_GAP_PX * this.s;
      if (dist >= gapPx || now - f.t >= CONFIG.SWIPE_GAP_MS * 1000) {
        if (!(this.isDead && this.isDead(x, y))) this._fire(x, y);
        f.lx = x; f.ly = y; f.t = now;
      }
      e.preventDefault();
    };
    const up = (e) => { this._fingers.delete(e.pointerId); };
    el.addEventListener('pointerdown', down, { passive: false });
    el.addEventListener('pointermove', move, { passive: false });
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  _fire(x, y) {
    const now = performance.now();
    if (now - this._lastShot < CONFIG.SHOT_MIN_GAP * 1000) return;
    // 1秒 20発まで
    while (this._times.length && now - this._times[0] > 1000) this._times.shift();
    if (this._times.length >= CONFIG.SHOTS_PER_SEC_MAX) return;
    this._times.push(now); this._lastShot = now;
    if (this.onShot) this.onShot(x, y);
  },

  clear() { this._fingers.clear(); },
};
